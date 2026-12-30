const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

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

async function listPayments(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      p.id,
      p.receipt_no,
      p.amount,
      p.method,
      p.reference_no,
      p.paid_on,
      p.note,
      p.is_void,
      p.void_reason,
      p.voided_at,
      p.created_at,
      inv.id as invoice_id,
      inv.invoice_no,
      inv.billing_month,
      inv.unit_id,
      inv.agreement_id,
      inv.total as invoice_total,
      inv.paid_amount as invoice_paid_amount,
      t.id as tenant_id,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.unit_no,
      b.id as building_id,
      b.name as building_name,
      u_rec.name as received_by_name,
      u_void.name as voided_by_name
  `;

  const fromClause = `
    FROM payments p
    JOIN invoices inv ON inv.id = p.invoice_id
    JOIN tenants t ON t.id = p.tenant_id
    JOIN units u ON u.id = inv.unit_id
    JOIN buildings b ON b.id = inv.building_id
    LEFT JOIN owner_licenses ol ON ol.owner_id = p.owner_id
    LEFT JOIN users u_rec ON u_rec.id = p.received_by
    LEFT JOIN users u_void ON u_void.id = p.voided_by
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['p.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['p.receipt_no', 'inv.invoice_no', 't.full_name', 'u.unit_no', 'p.reference_no'],
    idSearch: [
      { column: 'p.tenant_id', prefix: 'TEN' },
      { column: 'inv.unit_id', prefix: 'UNT' },
      { column: 'inv.agreement_id', prefix: 'AGR' },
    ],
    filterMappings: {
      is_void: 'p.is_void',
      method: 'p.method',
      tenant_id: 'p.tenant_id',
      invoice_id: 'p.invoice_id',
    },
    sortWhitelist: ['paid_on', 'amount', 'created_at', 'is_void'],
    defaultSort: 'p.paid_on',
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

async function findPaymentById(id, ownerId) {
  const sql = `
    SELECT 
      p.*,
      inv.invoice_no,
      inv.billing_month,
      inv.unit_id,
      inv.agreement_id,
      inv.total as invoice_total,
      inv.paid_amount as invoice_paid_amount,
      (inv.total - inv.paid_amount) as invoice_due_amount,
      inv.status as invoice_status,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      t.email as tenant_email,
      u.unit_no,
      b.name as building_name,
      b.address as building_address,
      ol.workspace_name,
      u_rec.name as received_by_name,
      u_void.name as voided_by_name
    FROM payments p
    JOIN invoices inv ON inv.id = p.invoice_id
    JOIN tenants t ON t.id = p.tenant_id
    JOIN units u ON u.id = inv.unit_id
    JOIN buildings b ON b.id = inv.building_id
    LEFT JOIN owner_licenses ol ON ol.owner_id = p.owner_id
    LEFT JOIN users u_rec ON u_rec.id = p.received_by
    LEFT JOIN users u_void ON u_void.id = p.voided_by
    WHERE p.id = $1 AND p.owner_id = $2;
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function recordPayment(ownerId, userId, data) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock invoice for update
    const invRes = await client.query(
      `SELECT id, invoice_no, total, paid_amount, status, tenant_id, agreement_id, billing_month
       FROM invoices 
       WHERE id = $1 AND owner_id = $2 
       FOR UPDATE`,
      [data.invoice_id, ownerId]
    );

    if (invRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Invoice not found in your workspace' };
    }

    const invoice = invRes.rows[0];

    // 2. Reject cancelled invoice
    if (invoice.status === 'CANCELLED') {
      throw { statusCode: 400, message: `Cannot record payment on cancelled invoice ${invoice.invoice_no}` };
    }

    // 3. Compute remaining due and validate against overpayment
    const total = Number(invoice.total);
    const currentPaid = Number(invoice.paid_amount);
    const due = Math.round((total - currentPaid) * 100) / 100;
    const paymentAmount = Math.round(Number(data.amount) * 100) / 100;

    if (paymentAmount <= 0) {
      throw { statusCode: 400, message: 'Payment amount must be greater than zero' };
    }

    if (paymentAmount > due) {
      throw {
        statusCode: 400,
        message: `Overpayment rejected: payment of ৳ ${paymentAmount.toFixed(2)} exceeds remaining due balance of ৳ ${due.toFixed(2)} on invoice ${invoice.invoice_no}`,
      };
    }

    // 4. Generate sequential receipt number
    const paidDate = data.paid_on || new Date().toISOString().split('T')[0];
    const [y, m] = paidDate.split('-');
    const receiptNo = await getNextReceiptNo(client, `${y}${m}`);

    // 5. Insert payment row
    const insRes = await client.query(
      `INSERT INTO payments (
        owner_id, invoice_id, tenant_id, receipt_no, amount, method, reference_no, paid_on, received_by, note
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        ownerId,
        invoice.id,
        invoice.tenant_id,
        receiptNo,
        paymentAmount,
        data.method,
        data.reference_no || null,
        paidDate,
        userId,
        data.note || null,
      ]
    );

    const payment = insRes.rows[0];

    // 6. Update invoice paid_amount and status
    const newPaidAmount = Math.round((currentPaid + paymentAmount) * 100) / 100;
    const newStatus = newPaidAmount >= total ? 'PAID' : 'PARTIAL';

    await client.query(
      `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
      [newPaidAmount, newStatus, invoice.id]
    );

    // 7. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'PAYMENT_COLLECTED', 'payments', $3, $4)`,
      [
        ownerId,
        userId,
        payment.id,
        JSON.stringify({
          receipt_no: payment.receipt_no,
          invoice_no: invoice.invoice_no,
          amount: paymentAmount,
          method: data.method,
          new_status: newStatus,
        }),
      ]
    );

    await client.query('COMMIT');
    return findPaymentById(payment.id, ownerId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function collectFifoDues(ownerId, userId, data) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Verify tenant belongs to owner
    const tCheck = await client.query(
      `SELECT id, full_name FROM tenants WHERE id = $1 AND owner_id = $2`,
      [data.tenant_id, ownerId]
    );
    if (tCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Tenant not found in your workspace' };
    }
    const tenant = tCheck.rows[0];

    // 2. Fetch all unpaid or partial invoices for this tenant, sorted oldest first (FIFO)
    const invRes = await client.query(
      `SELECT id, invoice_no, billing_month, total, paid_amount, (total - paid_amount) as due_amount, status
       FROM invoices
       WHERE tenant_id = $1 AND owner_id = $2 AND status IN ('UNPAID', 'PARTIAL')
       ORDER BY billing_month ASC, id ASC
       FOR UPDATE`,
      [data.tenant_id, ownerId]
    );

    if (invRes.rows.length === 0) {
      throw { statusCode: 400, message: `Tenant ${tenant.full_name} has no outstanding unpaid invoices` };
    }

    const unpaidInvoices = invRes.rows;
    const totalOutstanding = unpaidInvoices.reduce((sum, i) => sum + Number(i.due_amount), 0);
    const lumpSum = Math.round(Number(data.amount) * 100) / 100;

    if (lumpSum <= 0) {
      throw { statusCode: 400, message: 'Collection amount must be greater than zero' };
    }

    if (lumpSum > totalOutstanding) {
      throw {
        statusCode: 400,
        message: `Lump sum of ৳ ${lumpSum.toFixed(2)} exceeds total outstanding dues of ৳ ${totalOutstanding.toFixed(2)} across ${unpaidInvoices.length} unpaid invoices.`,
      };
    }

    // 3. FIFO Allocation loop
    let remainingAmount = lumpSum;
    const paidDate = data.paid_on || new Date().toISOString().split('T')[0];
    const [y, m] = paidDate.split('-');
    const yyyymm = `${y}${m}`;
    const allocations = [];

    for (const inv of unpaidInvoices) {
      if (remainingAmount <= 0) break;

      const due = Number(inv.due_amount);
      const allocated = Math.min(remainingAmount, due);
      const receiptNo = await getNextReceiptNo(client, yyyymm);

      // Insert payment row
      const insRes = await client.query(
        `INSERT INTO payments (
          owner_id, invoice_id, tenant_id, receipt_no, amount, method, reference_no, paid_on, received_by, note
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          ownerId,
          inv.id,
          tenant.id,
          receiptNo,
          allocated,
          data.method,
          data.reference_no || null,
          paidDate,
          userId,
          data.note ? `FIFO Dues: ${data.note}` : 'FIFO Multi-invoice collection',
        ]
      );

      // Update invoice
      const newPaid = Number(inv.paid_amount) + allocated;
      const newStatus = newPaid >= Number(inv.total) ? 'PAID' : 'PARTIAL';

      await client.query(
        `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
        [newPaid, newStatus, inv.id]
      );

      allocations.push({
        payment_id: insRes.rows[0].id,
        receipt_no: receiptNo,
        invoice_id: inv.id,
        invoice_no: inv.invoice_no,
        billing_month: inv.billing_month,
        allocated_amount: allocated,
        remaining_due: Math.round((due - allocated) * 100) / 100,
        status: newStatus,
      });

      remainingAmount = Math.round((remainingAmount - allocated) * 100) / 100;
    }

    // 4. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'FIFO_PAYMENT_COLLECTED', 'payments', $3, $4)`,
      [
        ownerId,
        userId,
        tenant.id,
        JSON.stringify({
          tenant_name: tenant.full_name,
          total_collected: lumpSum,
          invoices_settled: allocations.length,
        }),
      ]
    );

    await client.query('COMMIT');
    return {
      tenant_id: tenant.id,
      tenant_name: tenant.full_name,
      total_collected: lumpSum,
      allocations,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function voidPayment(id, ownerId, userId, voidReason) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock payment for update
    const pRes = await client.query(
      `SELECT * FROM payments WHERE id = $1 AND owner_id = $2 FOR UPDATE`,
      [id, ownerId]
    );
    if (pRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Payment record not found in your workspace' };
    }

    const payment = pRes.rows[0];

    // 2. Validate not already void
    if (payment.is_void) {
      throw { statusCode: 400, message: `Payment receipt ${payment.receipt_no} is already voided` };
    }

    // 3. Lock associated invoice
    const invRes = await client.query(
      `SELECT id, invoice_no, total, paid_amount, status, agreement_id FROM invoices WHERE id = $1 FOR UPDATE`,
      [payment.invoice_id]
    );
    if (invRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Associated invoice not found' };
    }
    const invoice = invRes.rows[0];

    // 4. Mark payment as void (immutable: never hard deleted)
    await client.query(
      `UPDATE payments 
       SET is_void = TRUE, void_reason = $1, voided_by = $2, voided_at = NOW() 
       WHERE id = $3`,
      [voidReason, userId, id]
    );

    // 5. If payment was auto-adjusted from advance rent or security deposit, restore that balance in ledger
    if (payment.method === 'ADVANCE_ADJUST' || payment.method === 'SECURITY_ADJUST') {
      const depositKind = payment.method === 'SECURITY_ADJUST' ? 'SECURITY' : 'ADVANCE_RENT';
      const label = depositKind === 'SECURITY' ? 'security deposit' : 'advance rent';
      await client.query(
        `INSERT INTO deposit_transactions (
          agreement_id, kind, txn, amount, invoice_id, note, created_by
        ) VALUES ($1, $2, 'RECEIVED', $3, $4, $5, $6)`,
        [
          invoice.agreement_id,
          depositKind,
          payment.amount,
          invoice.id,
          `Restored ${label} from voided receipt ${payment.receipt_no}: ${voidReason}`,
          userId,
        ]
      );
    }

    // 6. Decrement invoice paid_amount and re-evaluate status
    const currentPaid = Number(invoice.paid_amount);
    const payAmt = Number(payment.amount);
    const newPaidAmount = Math.max(0, Math.round((currentPaid - payAmt) * 100) / 100);
    const newStatus = newPaidAmount > 0 ? 'PARTIAL' : 'UNPAID';

    await client.query(
      `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
      [newPaidAmount, newStatus, invoice.id]
    );

    // 7. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'PAYMENT_VOIDED', 'payments', $3, $4)`,
      [
        ownerId,
        userId,
        id,
        JSON.stringify({
          receipt_no: payment.receipt_no,
          invoice_no: invoice.invoice_no,
          amount_reversed: payAmt,
          reason: voidReason,
        }),
      ]
    );

    await client.query('COMMIT');
    return findPaymentById(id, ownerId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getReceiptData(id, ownerId) {
  return findPaymentById(id, ownerId);
}

module.exports = {
  listPayments,
  findPaymentById,
  recordPayment,
  collectFifoDues,
  voidPayment,
  getReceiptData,
};
