const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

function formatMonthDate(monthStr) {
  if (!monthStr) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  }
  if (monthStr.length === 7) return `${monthStr}-01`;
  const parts = monthStr.split('-');
  return `${parts[0]}-${parts[1]}-01`;
}

function toUtcDateOnly(val) {
  if (val instanceof Date) {
    return new Date(Date.UTC(val.getFullYear(), val.getMonth(), val.getDate()));
  }
  const str = String(val || '').slice(0, 10);
  const [y, m, d] = str.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

async function listInvoices(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      inv.id,
      inv.invoice_no,
      inv.billing_month,
      inv.issue_date,
      inv.due_date,
      inv.subtotal,
      inv.late_fee,
      inv.late_fee_applied,
      inv.discount,
      inv.total,
      inv.paid_amount,
      (inv.total - inv.paid_amount) as due_amount,
      inv.status,
      inv.created_at,
      t.id as tenant_id,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.id as unit_id,
      u.unit_no,
      b.id as building_id,
      b.name as building_name,
      a.id as agreement_id,
      (inv.status IN ('UNPAID', 'PARTIAL') AND CURRENT_DATE > inv.due_date) as is_overdue,
      CASE 
        WHEN inv.status IN ('UNPAID', 'PARTIAL') AND CURRENT_DATE > inv.due_date 
        THEN (CURRENT_DATE - inv.due_date)
        ELSE 0 
      END as overdue_days
  `;

  const fromClause = `
    FROM invoices inv
    JOIN agreements a ON a.id = inv.agreement_id
    JOIN tenants t ON t.id = inv.tenant_id
    JOIN units u ON u.id = inv.unit_id
    JOIN buildings b ON b.id = inv.building_id
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['inv.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['inv.invoice_no', 't.full_name', 'u.unit_no', 'b.name', 't.phone'],
    idSearch: [
      { column: 'inv.agreement_id', prefix: 'AGR' },
      { column: 'inv.tenant_id', prefix: 'TEN' },
      { column: 'inv.unit_id', prefix: 'UNT' },
    ],
    filterMappings: {
      status: 'inv.status',
      building_id: 'inv.building_id',
      tenant_id: 'inv.tenant_id',
      billing_month: 'inv.billing_month',
    },
    sortWhitelist: ['billing_month', 'due_date', 'total', 'paid_amount', 'created_at', 'status'],
    defaultSort: 'inv.billing_month',
    defaultOrder: 'desc',
  });

  const [dataResult, countResult] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  return {
    data: dataResult.rows,
    meta: buildPaginationMeta(countResult.rows[0]?.total || 0, page, limit),
  };
}

async function findInvoiceById(id, ownerId) {
  const sql = `
    SELECT 
      inv.*,
      (inv.total - inv.paid_amount) as due_amount,
      (inv.status IN ('UNPAID', 'PARTIAL') AND CURRENT_DATE > inv.due_date) as is_overdue,
      CASE 
        WHEN inv.status IN ('UNPAID', 'PARTIAL') AND CURRENT_DATE > inv.due_date 
        THEN (CURRENT_DATE - inv.due_date)
        ELSE 0 
      END as overdue_days,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      t.email as tenant_email,
      t.nid_number as tenant_nid,
      u.unit_no,
      u.area_sqft,
      b.id as building_id,
      b.name as building_name,
      b.address as building_address,
      ol.workspace_name,
      a.id as agreement_id,
      a.due_day,
      a.grace_days,
      a.late_fee_type,
      a.late_fee_value,
      a.start_date as agreement_start_date,
      a.end_date as agreement_end_date
    FROM invoices inv
    JOIN agreements a ON a.id = inv.agreement_id
    JOIN tenants t ON t.id = inv.tenant_id
    JOIN units u ON u.id = inv.unit_id
    JOIN buildings b ON b.id = inv.building_id
    LEFT JOIN owner_licenses ol ON ol.owner_id = inv.owner_id
    WHERE inv.id = $1 AND inv.owner_id = $2;
  `;
  const res = await query(sql, [id, ownerId]);
  if (!res.rows[0]) return null;

  const invoice = res.rows[0];

  // Fetch line items
  const itemsRes = await query(
    `SELECT ii.*, bt.name as bill_name, bt.calc as bill_calc
     FROM invoice_items ii
     LEFT JOIN bill_types bt ON bt.id = ii.bill_type_id
     WHERE ii.invoice_id = $1
     ORDER BY ii.id ASC`,
    [id]
  );
  invoice.items = itemsRes.rows;

  // Fetch payments
  const paymentsRes = await query(
    `SELECT p.*, u.name as received_by_name
     FROM payments p
     LEFT JOIN users u ON u.id = p.received_by
     WHERE p.invoice_id = $1
     ORDER BY p.paid_on DESC, p.id DESC`,
    [id]
  );
  invoice.payments = paymentsRes.rows;

  return invoice;
}

async function getNextInvoiceNo(client, yyyymm) {
  // Use advisory lock scoped to this transaction to prevent concurrent duplicate invoice_no generation
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('seq_invoice_' || $1))`, [yyyymm]);
  const prefix = `INV-${yyyymm}-`;
  const lastRes = await client.query(
    `SELECT invoice_no FROM invoices WHERE invoice_no LIKE $1 ORDER BY id DESC LIMIT 1`,
    [`${prefix}%`]
  );

  let seq = 1;
  if (lastRes.rows.length > 0) {
    const lastNo = lastRes.rows[0].invoice_no;
    const parts = lastNo.split('-');
    const lastSeq = parseInt(parts[2], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

async function getNextReceiptNo(client, yyyymm) {
  // Use advisory lock scoped to this transaction to prevent concurrent duplicate receipt_no generation
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('seq_receipt_' || $1))`, [yyyymm]);
  const prefix = `REC-${yyyymm}-`;
  const lastRes = await client.query(
    `SELECT receipt_no FROM payments WHERE receipt_no LIKE $1 ORDER BY id DESC LIMIT 1`,
    [`${prefix}%`]
  );

  let seq = 1;
  if (lastRes.rows.length > 0) {
    const lastNo = lastRes.rows[0].receipt_no;
    const parts = lastNo.split('-');
    const lastSeq = parseInt(parts[2], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

async function generateMonthlyInvoices(ownerId, userId, options = {}) {
  const billingMonth = formatMonthDate(options.billing_month);
  const autoAdjustAdvance = options.auto_adjust_advance !== false;
  const buildingId = options.building_id || null;

  const [yearStr, monthStr] = billingMonth.split('-');
  const yyyymm = `${yearStr}${monthStr}`;
  const daysInMonth = new Date(Date.UTC(Number(yearStr), Number(monthStr), 0)).getUTCDate();
  const monthStartDate = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
  const monthEndDate = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, daysInMonth));

  // Query eligible active agreements
  let agSql = `
    SELECT 
      a.id as agreement_id,
      a.tenant_id,
      a.unit_id,
      u.building_id,
      u.unit_no,
      b.name as building_name,
      t.full_name as tenant_name,
      a.start_date,
      a.end_date,
      a.monthly_rent,
      a.service_charge,
      a.due_day,
      a.grace_days,
      a.late_fee_type,
      a.late_fee_value
    FROM agreements a
    JOIN units u ON u.id = a.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN tenants t ON t.id = a.tenant_id
    WHERE a.owner_id = $1 
      AND a.status = 'ACTIVE'
      AND a.start_date <= $2::DATE
      AND a.end_date >= $3::DATE
  `;
  const agParams = [ownerId, `${yearStr}-${monthStr}-${daysInMonth}`, `${yearStr}-${monthStr}-01`];

  if (buildingId) {
    agSql += ` AND u.building_id = $4`;
    agParams.push(buildingId);
  }

  agSql += ` ORDER BY b.name ASC, u.unit_no ASC`;

  const agreementsRes = await query(agSql, agParams);
  const agreements = agreementsRes.rows;

  const results = {
    billing_month: billingMonth,
    total_eligible: agreements.length,
    generated_count: 0,
    skipped_count: 0,
    invoices: [],
  };

  const client = await getClient();

  try {
    for (const ag of agreements) {
      // 1. Idempotency check: Skip if a NON-CANCELLED invoice for this agreement and billing_month already exists
      const existingCheck = await client.query(
        `SELECT id, invoice_no FROM invoices WHERE agreement_id = $1 AND billing_month = $2 AND status != 'CANCELLED'`,
        [ag.agreement_id, billingMonth]
      );

      if (existingCheck.rows.length > 0) {
        results.skipped_count += 1;
        continue;
      }

      await client.query('BEGIN');

      // 2. Generate unique sequential invoice number
      const invoiceNo = await getNextInvoiceNo(client, yyyymm);

      // 3. Calculate due date
      const dueDay = Math.min(ag.due_day || 10, daysInMonth);
      const dueDate = `${yearStr}-${monthStr}-${String(dueDay).padStart(2, '0')}`;

      // 4. Rent calculation with pro-rata logic (BR-A6) — timezone-safe UTC calendar days
      const agStartDate = toUtcDateOnly(ag.start_date);
      let rentAmount = Number(ag.monthly_rent);
      let rentDesc = 'Monthly Rent';

      if (agStartDate > monthStartDate && agStartDate <= monthEndDate) {
        // Agreement started mid-month
        const activeDays = Math.round((monthEndDate - agStartDate) / (1000 * 60 * 60 * 24)) + 1;
        rentAmount = Math.round((Number(ag.monthly_rent) * (activeDays / daysInMonth)) * 100) / 100;
        rentDesc = `Pro-rata Rent (${activeDays}/${daysInMonth} days)`;
      }

      const items = [
        {
          item_type: 'RENT',
          bill_type_id: null,
          description: rentDesc,
          quantity: 1,
          unit_price: rentAmount,
          amount: rentAmount,
        },
      ];

      // 5. Service charge line item
      if (Number(ag.service_charge) > 0) {
        items.push({
          item_type: 'SERVICE_CHARGE',
          bill_type_id: null,
          description: 'Building Service Charge',
          quantity: 1,
          unit_price: Number(ag.service_charge),
          amount: Number(ag.service_charge),
        });
      }

      // 6. Utility bills from agreement_bills
      const billsRes = await client.query(
        `SELECT ab.override_amount, bt.id as bill_type_id, bt.name, bt.calc, bt.default_amount, bt.fixed_service_charge
         FROM agreement_bills ab
         JOIN bill_types bt ON bt.id = ab.bill_type_id
         WHERE ab.agreement_id = $1 AND bt.is_active = TRUE`,
        [ag.agreement_id]
      );

      for (const bill of billsRes.rows) {
        if (bill.calc === 'METERED') {
          // Look up reading
          const mrRes = await client.query(
            `SELECT units_consumed, current_reading, previous_reading
             FROM meter_readings 
             WHERE unit_id = $1 AND bill_type_id = $2 AND billing_month = $3`,
            [ag.unit_id, bill.bill_type_id, billingMonth]
          );

          if (mrRes.rows.length > 0) {
            const consumed = Number(mrRes.rows[0].units_consumed);
            const rate = Number(bill.override_amount !== null ? bill.override_amount : bill.default_amount);
            const fixedFee = Number(bill.fixed_service_charge || 0);
            const billAmount = Math.round((consumed * rate + fixedFee) * 100) / 100;
            const desc = `${bill.name}: ${consumed} units @ ৳ ${rate}${fixedFee > 0 ? ` + ৳ ${fixedFee} svc` : ''}`;

            items.push({
              item_type: 'BILL',
              bill_type_id: bill.bill_type_id,
              description: desc,
              quantity: consumed,
              unit_price: rate,
              amount: billAmount,
            });
          } else {
            // Missing meter reading flag
            items.push({
              item_type: 'BILL',
              bill_type_id: bill.bill_type_id,
              description: `${bill.name}: PENDING METER READING`,
              quantity: 0,
              unit_price: 0,
              amount: 0,
            });
          }
        } else if (bill.calc === 'ONE_TIME') {
          // ONE_TIME bill: only charge once per agreement across non-cancelled invoices
          const priorOneTime = await client.query(
            `SELECT ii.id
             FROM invoice_items ii
             JOIN invoices i ON i.id = ii.invoice_id
             WHERE i.agreement_id = $1
               AND ii.bill_type_id = $2
               AND i.status != 'CANCELLED'
             LIMIT 1`,
            [ag.agreement_id, bill.bill_type_id]
          );
          if (priorOneTime.rows.length > 0) {
            continue;
          }
          const rate = Number(bill.override_amount !== null ? bill.override_amount : bill.default_amount);
          items.push({
            item_type: 'BILL',
            bill_type_id: bill.bill_type_id,
            description: `${bill.name} (one-time)`,
            quantity: 1,
            unit_price: rate,
            amount: rate,
          });
        } else {
          // Fixed recurring bill
          const rate = Number(bill.override_amount !== null ? bill.override_amount : bill.default_amount);
          items.push({
            item_type: 'BILL',
            bill_type_id: bill.bill_type_id,
            description: `${bill.name} (${bill.calc.toLowerCase()})`,
            quantity: 1,
            unit_price: rate,
            amount: rate,
          });
        }
      }

      // 7. Calculate subtotal & total
      const subtotal = items.reduce((sum, item) => sum + Number(item.amount), 0);
      const total = subtotal;

      // 8. Insert invoice
      const insInvRes = await client.query(
        `INSERT INTO invoices (
          owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id,
          billing_month, due_date, subtotal, late_fee, discount, total, paid_amount, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, 0, $10, 0, 'UNPAID')
        RETURNING *`,
        [
          ownerId,
          invoiceNo,
          ag.agreement_id,
          ag.tenant_id,
          ag.unit_id,
          ag.building_id,
          billingMonth,
          dueDate,
          subtotal,
          total,
        ]
      );
      const invoice = insInvRes.rows[0];

      // 9. Insert invoice items
      for (const item of items) {
        await client.query(
          `INSERT INTO invoice_items (invoice_id, item_type, bill_type_id, description, quantity, unit_price, amount)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [invoice.id, item.item_type, item.bill_type_id, item.description, item.quantity, item.unit_price, item.amount]
        );
      }

      // 10. Advance Rent Auto-Adjustment (if enabled & available)
      if (autoAdjustAdvance && total > 0) {
        const advRes = await client.query(
          `SELECT txn, SUM(amount) as sum_amt
           FROM deposit_transactions
           WHERE agreement_id = $1 AND kind = 'ADVANCE_RENT'
           GROUP BY txn`,
          [ag.agreement_id]
        );

        let advReceived = 0, advAdjusted = 0, advRefunded = 0;
        advRes.rows.forEach((r) => {
          const amt = Number(r.sum_amt) || 0;
          if (r.txn === 'RECEIVED') advReceived += amt;
          else if (r.txn === 'ADJUSTED') advAdjusted += amt;
          else if (r.txn === 'REFUNDED') advRefunded += amt;
        });

        const availableAdvance = advReceived - advAdjusted - advRefunded;
        if (availableAdvance > 0) {
          const adjustAmount = Math.min(availableAdvance, total);

          // Insert into deposit_transactions as ADJUSTED
          await client.query(
            `INSERT INTO deposit_transactions (
              agreement_id, kind, txn, amount, invoice_id, note, created_by
            ) VALUES ($1, 'ADVANCE_RENT', 'ADJUSTED', $2, $3, $4, $5)`,
            [
              ag.agreement_id,
              adjustAmount,
              invoice.id,
              `Advance rent auto-adjusted for invoice ${invoice.invoice_no}`,
              userId,
            ]
          );

          // Generate receipt number
          const receiptNo = await getNextReceiptNo(client, yyyymm);

          // Insert into payments
          await client.query(
            `INSERT INTO payments (
              owner_id, invoice_id, tenant_id, receipt_no, amount, method, note, received_by
            ) VALUES ($1, $2, $3, $4, $5, 'ADVANCE_ADJUST', $6, $7)`,
            [
              ownerId,
              invoice.id,
              ag.tenant_id,
              receiptNo,
              adjustAmount,
              `Auto-adjusted from advance rent ledger`,
              userId,
            ]
          );

          // Update invoice paid_amount and status
          const newStatus = adjustAmount >= total ? 'PAID' : 'PARTIAL';
          await client.query(
            `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
            [adjustAmount, newStatus, invoice.id]
          );
          invoice.paid_amount = adjustAmount;
          invoice.status = newStatus;
        }
      }

      await client.query('COMMIT');
      results.generated_count += 1;
      results.invoices.push({
        id: invoice.id,
        invoice_no: invoice.invoice_no,
        unit_no: ag.unit_no,
        tenant_name: ag.tenant_name,
        total,
        paid_amount: invoice.paid_amount,
        status: invoice.status,
      });
    }

    return results;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function cancelInvoice(id, ownerId, userId, reason) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const lockRes = await client.query(
      `SELECT * FROM invoices WHERE id = $1 AND owner_id = $2 FOR UPDATE`,
      [id, ownerId]
    );
    if (lockRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Invoice not found in your workspace' };
    }

    const invoice = lockRes.rows[0];
    if (invoice.status === 'CANCELLED') {
      throw { statusCode: 400, message: 'Invoice is already cancelled' };
    }

    if (Number(invoice.paid_amount) > 0) {
      throw {
        statusCode: 400,
        message: `Cannot cancel invoice ${invoice.invoice_no} because it has payments recorded (BDT ${invoice.paid_amount}). Payments must be voided first.`,
      };
    }

    await client.query(
      `UPDATE invoices SET status = 'CANCELLED', cancelled_reason = $1, updated_at = NOW() WHERE id = $2 AND owner_id = $3`,
      [reason, id, ownerId]
    );

    await client.query('COMMIT');
    return findInvoiceById(id, ownerId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getAgingDues(ownerId, queryParams = {}) {
  const buildingId = queryParams.building_id || null;

  let sql = `
    SELECT 
      inv.id,
      inv.invoice_no,
      inv.billing_month,
      inv.issue_date,
      inv.due_date,
      inv.total,
      inv.paid_amount,
      (inv.total - inv.paid_amount) as due_amount,
      inv.late_fee,
      inv.late_fee_applied,
      inv.status,
      t.id as tenant_id,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.unit_no,
      b.id as building_id,
      b.name as building_name,
      GREATEST(0, (CURRENT_DATE - inv.due_date)) as overdue_days,
      CASE 
        WHEN CURRENT_DATE <= inv.due_date THEN 'CURRENT'
        WHEN (CURRENT_DATE - inv.due_date) BETWEEN 1 AND 30 THEN '1_30'
        WHEN (CURRENT_DATE - inv.due_date) BETWEEN 31 AND 60 THEN '31_60'
        WHEN (CURRENT_DATE - inv.due_date) BETWEEN 61 AND 90 THEN '61_90'
        ELSE '90_PLUS'
      END as aging_bucket
    FROM invoices inv
    JOIN tenants t ON t.id = inv.tenant_id
    JOIN units u ON u.id = inv.unit_id
    JOIN buildings b ON b.id = inv.building_id
    WHERE inv.owner_id = $1 
      AND inv.status IN ('UNPAID', 'PARTIAL')
      AND (inv.total - inv.paid_amount) > 0
  `;

  const params = [ownerId];
  if (buildingId) {
    sql += ` AND inv.building_id = $2`;
    params.push(buildingId);
  }

  sql += ` ORDER BY inv.due_date ASC, inv.id ASC`;

  const res = await query(sql, params);
  const rows = res.rows;

  const summary = {
    total_outstanding: 0,
    current: 0,
    bucket_1_30: 0,
    bucket_31_60: 0,
    bucket_61_90: 0,
    bucket_90_plus: 0,
    total_invoices: rows.length,
  };

  rows.forEach((r) => {
    const due = Number(r.due_amount);
    summary.total_outstanding += due;
    if (r.aging_bucket === 'CURRENT') summary.current += due;
    else if (r.aging_bucket === '1_30') summary.bucket_1_30 += due;
    else if (r.aging_bucket === '31_60') summary.bucket_31_60 += due;
    else if (r.aging_bucket === '61_90') summary.bucket_61_90 += due;
    else if (r.aging_bucket === '90_PLUS') summary.bucket_90_plus += due;
  });

  return {
    summary,
    invoices: rows,
  };
}

async function assessLateFees(ownerId) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Query unpaid/partial invoices past grace days where late fee not yet applied
    const sql = `
      SELECT 
        inv.id,
        inv.invoice_no,
        inv.total,
        inv.paid_amount,
        inv.due_date,
        (inv.total - inv.paid_amount) as due_amount,
        a.grace_days,
        a.late_fee_type,
        a.late_fee_value,
        a.tenant_id
      FROM invoices inv
      JOIN agreements a ON a.id = inv.agreement_id
      WHERE inv.owner_id = $1
        AND inv.status IN ('UNPAID', 'PARTIAL')
        AND inv.late_fee_applied = FALSE
        AND CURRENT_DATE > (inv.due_date + (COALESCE(a.grace_days, 0) || ' days')::INTERVAL)
        AND a.late_fee_type != 'NONE'
        AND a.late_fee_value > 0
      FOR UPDATE OF inv;
    `;

    const res = await client.query(sql, [ownerId]);
    const eligible = res.rows;
    const assessed = [];

    for (const inv of eligible) {
      let fee = 0;
      if (inv.late_fee_type === 'FIXED') {
        fee = Number(inv.late_fee_value);
      } else if (inv.late_fee_type === 'PERCENT') {
        fee = Math.round((Number(inv.due_amount) * (Number(inv.late_fee_value) / 100)) * 100) / 100;
      }

      if (fee <= 0) continue;

      // 1. Insert adjustment item in invoice_items
      await client.query(
        `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
         VALUES ($1, 'ADJUSTMENT', $2, 1, $3, $3)`,
        [inv.id, `Late Payment Assessment (${inv.late_fee_type})`, fee]
      );

      // 2. Update invoice total and late_fee
      const newTotal = Number(inv.total) + fee;
      await client.query(
        `UPDATE invoices 
         SET late_fee = $1, total = $2, late_fee_applied = TRUE, updated_at = NOW() 
         WHERE id = $3`,
        [fee, newTotal, inv.id]
      );

      assessed.push({
        invoice_id: inv.id,
        invoice_no: inv.invoice_no,
        fee,
        new_total: newTotal,
      });
    }

    await client.query('COMMIT');
    return {
      assessed_count: assessed.length,
      assessed_invoices: assessed,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function waiveLateFee(id, ownerId, userId, reason) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const invRes = await client.query(
      `SELECT id, invoice_no, total, paid_amount, status, late_fee, late_fee_applied FROM invoices WHERE id = $1 AND owner_id = $2 FOR UPDATE`,
      [id, ownerId]
    );

    if (invRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Invoice not found in your workspace' };
    }

    const invoice = invRes.rows[0];
    const lateFee = Number(invoice.late_fee);

    if (lateFee <= 0) {
      throw { statusCode: 400, message: 'No late fee assessed on this invoice to waive' };
    }

    const paidAmount = Number(invoice.paid_amount) || 0;
    const calculatedTotal = Math.max(0, Math.round((Number(invoice.total) - lateFee) * 100) / 100);
    if (calculatedTotal < paidAmount) {
      throw {
        statusCode: 400,
        message: 'Cannot waive late fee: paid amount exceeds the reduced invoice total. Void excess payment first.',
      };
    }

    // 1. Insert negative adjustment item
    await client.query(
      `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
       VALUES ($1, 'ADJUSTMENT', $2, 1, $3, $3)`,
      [invoice.id, `Waived Late Fee: ${reason || 'Administrative waiver'}`, -lateFee]
    );

    // 2. Update invoice total and zero out late_fee with valid PG enum status (never NULL)
    const newTotal = calculatedTotal;
    const newStatus =
      paidAmount >= newTotal && newTotal > 0
        ? 'PAID'
        : paidAmount > 0
        ? 'PARTIAL'
        : 'UNPAID';

    await client.query(
      `UPDATE invoices 
       SET late_fee = 0, total = $1, status = $2, late_fee_applied = TRUE, updated_at = NOW() 
       WHERE id = $3`,
      [newTotal, newStatus, invoice.id]
    );

    // 3. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'LATE_FEE_WAIVED', 'invoices', $3, $4)`,
      [
        ownerId,
        userId,
        invoice.id,
        JSON.stringify({ invoice_no: invoice.invoice_no, waived_amount: lateFee, reason }),
      ]
    );

    await client.query('COMMIT');
    return findInvoiceById(invoice.id, ownerId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function precheckMissingMeters(ownerId, billingMonthStr, buildingId = null) {
  const billingMonth = formatMonthDate(billingMonthStr);
  const [yearStr, monthStr] = billingMonth.split('-');
  const daysInMonth = new Date(Number(yearStr), Number(monthStr), 0).getDate();
  const monthEnd = `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, '0')}`;

  const params = [ownerId, billingMonth, monthEnd];
  let buildingFilterSql = '';
  if (buildingId) {
    buildingFilterSql = ' AND u.building_id = $4';
    params.push(Number(buildingId));
  }

  const sql = `
    SELECT
      a.id AS agreement_id,
      u.id AS unit_id,
      u.unit_no,
      b.id AS building_id,
      b.name AS building_name,
      t.full_name AS tenant_name,
      bt.id AS bill_type_id,
      bt.name AS bill_type_name
    FROM agreements a
    JOIN units u ON u.id = a.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN tenants t ON t.id = a.tenant_id
    JOIN agreement_bills ab ON ab.agreement_id = a.id
    JOIN bill_types bt ON bt.id = ab.bill_type_id AND bt.calc = 'METERED' AND bt.is_active = TRUE
    LEFT JOIN meter_readings mr
      ON mr.unit_id = a.unit_id
      AND mr.bill_type_id = bt.id
      AND mr.billing_month = $2::DATE
    WHERE a.owner_id = $1
      AND a.status = 'ACTIVE'
      AND a.start_date <= $3::DATE
      AND a.end_date >= $2::DATE
      AND mr.id IS NULL
      ${buildingFilterSql}
    ORDER BY b.name ASC, u.unit_no ASC, bt.name ASC;
  `;

  const res = await query(sql, params);
  return {
    billing_month: billingMonth,
    missing_count: res.rows.length,
    units: res.rows,
  };
}

module.exports = {
  listInvoices,
  findInvoiceById,
  precheckMissingMeters,
  generateMonthlyInvoices,
  cancelInvoice,
  getAgingDues,
  assessLateFees,
  waiveLateFee,
};
