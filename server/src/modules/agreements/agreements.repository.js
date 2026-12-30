const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

async function listAgreements(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      a.id,
      a.owner_id,
      a.tenant_id,
      a.unit_id,
      a.start_date,
      a.end_date,
      a.monthly_rent,
      a.service_charge,
      a.due_day,
      a.grace_days,
      a.late_fee_type,
      a.late_fee_value,
      a.annual_increment_percent,
      a.advance_months,
      a.security_deposit,
      a.status,
      a.terminated_at,
      a.created_at,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.unit_no,
      b.id as building_id,
      b.name as building_name,
      f.floor_no,
      (a.end_date - CURRENT_DATE) as days_until_expiry
  `;

  const fromClause = `
    FROM agreements a
    JOIN tenants t ON t.id = a.tenant_id
    JOIN units u ON u.id = a.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN floors f ON f.id = u.floor_id
  `;

  const whereClauses = ['a.owner_id = $1'];
  const initialParams = [ownerId];

  if (queryParams.expiring_within) {
    const days = parseInt(queryParams.expiring_within, 10);
    if (!isNaN(days)) {
      whereClauses.push(`a.status = 'ACTIVE' AND a.end_date >= CURRENT_DATE AND a.end_date <= CURRENT_DATE + $${initialParams.length + 1}::INTEGER`);
      initialParams.push(days);
    }
  }

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses,
    initialParams,
    queryParams,
    searchColumns: ['t.full_name', 'u.unit_no', 'b.name', 't.phone'],
    idSearch: [
      { column: 'a.id', prefix: 'AGR' },
      { column: 't.id', prefix: 'TEN' },
      { column: 'u.id', prefix: 'UNT' },
    ],
    filterMappings: {
      status: 'a.status',
      building_id: 'b.id',
    },
    sortWhitelist: ['end_date', 'start_date', 'monthly_rent', 'created_at', 'status'],
    defaultSort: 'a.end_date',
    defaultOrder: 'asc',
  });

  const [dataResult, countResult] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countResult.rows[0]?.total || 0, page, limit);

  return {
    data: dataResult.rows,
    meta,
  };
}

async function findAgreementById(id, ownerId) {
  const sql = `
    SELECT 
      a.*,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      t.email as tenant_email,
      t.nid_number as tenant_nid,
      t.permanent_address as tenant_permanent_address,
      t.emergency_contact_name,
      t.emergency_contact_phone,
      t.emergency_contact_relation,
      t.photo_url as tenant_photo,
      t.nid_verified,
      owner_u.name as landlord_name,
      owner_u.email as landlord_email,
      owner_u.phone as landlord_phone,
      ol.workspace_name,
      u.unit_no,
      u.base_rent as unit_base_rent,
      u.area_sqft,
      u.bedrooms,
      u.bathrooms,
      b.id as building_id,
      b.name as building_name,
      b.address as building_address,
      f.floor_no,
      f.label as floor_label,
      (a.end_date - CURRENT_DATE) as days_until_expiry
    FROM agreements a
    JOIN tenants t ON t.id = a.tenant_id
    JOIN users owner_u ON owner_u.id = a.owner_id
    LEFT JOIN owner_licenses ol ON ol.owner_id = a.owner_id
    JOIN units u ON u.id = a.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN floors f ON f.id = u.floor_id
    WHERE a.id = $1 AND a.owner_id = $2;
  `;
  const res = await query(sql, [id, ownerId]);
  if (!res.rows[0]) return null;

  const agreement = res.rows[0];

  // Fetch configured utility bills
  const billsRes = await query(
    `SELECT ab.*, bt.name as bill_name, bt.calc, bt.default_amount, bt.fixed_service_charge
     FROM agreement_bills ab
     JOIN bill_types bt ON bt.id = ab.bill_type_id
     WHERE ab.agreement_id = $1`,
    [id]
  );
  agreement.bills = billsRes.rows;

  // Fetch deposit transactions summary
  const depositsRes = await query(
    `SELECT 
      kind,
      txn,
      SUM(amount) as total_amount
     FROM deposit_transactions
     WHERE agreement_id = $1
     GROUP BY kind, txn`,
    [id]
  );

  let advanceReceived = 0, advanceAdjusted = 0, advanceRefunded = 0;
  let securityReceived = 0, securityDeducted = 0, securityRefunded = 0;

  depositsRes.rows.forEach((r) => {
    const amt = Number(r.total_amount) || 0;
    if (r.kind === 'ADVANCE_RENT') {
      if (r.txn === 'RECEIVED') advanceReceived += amt;
      else if (r.txn === 'ADJUSTED') advanceAdjusted += amt;
      else if (r.txn === 'REFUNDED') advanceRefunded += amt;
    } else if (r.kind === 'SECURITY') {
      if (r.txn === 'RECEIVED') securityReceived += amt;
      else if (r.txn === 'DEDUCTED') securityDeducted += amt;
      else if (r.txn === 'REFUNDED') securityRefunded += amt;
    }
  });

  agreement.advance_balance = advanceReceived - advanceAdjusted - advanceRefunded;
  agreement.security_balance = securityReceived - securityDeducted - securityRefunded;

  return agreement;
}

/**
 * Execute Move-In in a single database transaction with row-level locking
 */
async function executeMoveInTransaction({
  owner_id,
  user_id,
  tenant_id,
  unit_id,
  start_date,
  end_date,
  monthly_rent,
  service_charge = 0,
  due_day = 10,
  grace_days = 0,
  late_fee_type = 'NONE',
  late_fee_value = 0,
  annual_increment_percent = 0,
  advance_months = 0,
  security_deposit = 0,
  bills = [],
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock unit row for update and verify ownership (H2 + prevents concurrent move-in race condition)
    const unitRes = await client.query(
      `SELECT u.id, u.building_id, u.unit_no, u.status
       FROM units u
       JOIN buildings b ON b.id = u.building_id
       WHERE u.id = $1 AND b.owner_id = $2
       FOR UPDATE OF u`,
      [unit_id, owner_id]
    );

    if (unitRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Target apartment unit does not exist in your workspace' };
    }

    const unit = unitRes.rows[0];

    // 2. Enforce unit status is VACANT
    if (unit.status !== 'VACANT') {
      throw {
        statusCode: 409,
        message: `Conflict: Unit ${unit.unit_no} is currently ${unit.status}. Move-in requires a VACANT unit.`,
      };
    }

    // 3. Ensure no active agreement exists for unit (BR-A1)
    const activeAgCheck = await client.query(
      `SELECT id FROM agreements WHERE unit_id = $1 AND status = 'ACTIVE'`,
      [unit_id]
    );
    if (activeAgCheck.rows.length > 0) {
      throw {
        statusCode: 409,
        message: `Conflict: Unit ${unit.unit_no} already has an active lease agreement.`,
      };
    }

    // 4. Insert into agreements table
    const agInsertSql = `
      INSERT INTO agreements (
        owner_id, tenant_id, unit_id, start_date, end_date, monthly_rent, service_charge,
        due_day, grace_days, late_fee_type, late_fee_value, annual_increment_percent,
        advance_months, security_deposit, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'ACTIVE')
      RETURNING *;
    `;
    const agRes = await client.query(agInsertSql, [
      owner_id,
      tenant_id,
      unit_id,
      start_date,
      end_date,
      monthly_rent,
      service_charge || 0,
      due_day || 10,
      grace_days || 0,
      late_fee_type || 'NONE',
      late_fee_value || 0,
      annual_increment_percent || 0,
      advance_months || 0,
      security_deposit || 0,
    ]);

    const agreement = agRes.rows[0];

    // 5. Attach utility bill types to agreement_bills (H2: verify every bill_type_id belongs to owner_id)
    if (bills && bills.length > 0) {
      const requestedIds = [...new Set(bills.map((b) => Number(b.bill_type_id)).filter(Boolean))];
      if (requestedIds.length > 0) {
        const btCheck = await client.query(
          `SELECT id FROM bill_types WHERE id = ANY($1::bigint[]) AND owner_id = $2`,
          [requestedIds, owner_id]
        );
        if (btCheck.rows.length !== requestedIds.length) {
          throw {
            statusCode: 400,
            message: 'One or more utility bill types do not belong to your workspace.',
          };
        }
      }
      for (const bill of bills) {
        await client.query(
          `INSERT INTO agreement_bills (agreement_id, bill_type_id, override_amount)
           VALUES ($1, $2, $3)
           ON CONFLICT (agreement_id, bill_type_id) DO UPDATE SET override_amount = EXCLUDED.override_amount`,
          [agreement.id, bill.bill_type_id, bill.override_amount || null]
        );
      }
    }

    // 6. Record Advance Rent in deposit ledger if advance_months > 0
    if (advance_months > 0) {
      const advanceAmount = Number(monthly_rent) * Number(advance_months);
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'ADVANCE_RENT', 'RECEIVED', $2, $3, $4, $5)`,
        [
          agreement.id,
          advanceAmount,
          `Advance rent paid on move-in (${advance_months} months @ ৳ ${monthly_rent})`,
          start_date || new Date(),
          user_id,
        ]
      );
    }

    // 7. Record Security Deposit in deposit ledger if security_deposit > 0
    if (security_deposit > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'SECURITY', 'RECEIVED', $2, 'Security deposit collected on move-in', $3, $4)`,
        [agreement.id, security_deposit, start_date || new Date(), user_id]
      );
    }

    // 8. Update unit status to OCCUPIED and clear vacant_since (BR-P2)
    await client.query(
      `UPDATE units SET status = 'OCCUPIED', vacant_since = NULL, updated_at = NOW() WHERE id = $1`,
      [unit_id]
    );

    // 9. Log activity in activity_logs
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'MOVE_IN', 'agreements', $3, $4)`,
      [
        owner_id,
        user_id,
        agreement.id,
        JSON.stringify({
          unit_no: unit.unit_no,
          tenant_id,
          monthly_rent,
          start_date,
          end_date,
          advance_months,
          security_deposit,
        }),
      ]
    );

    await client.query('COMMIT');
    return agreement;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateAgreement(id, ownerId, fields) {
  const updates = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  if (updates.length === 0) return findAgreementById(id, ownerId);

  updates.push(`updated_at = NOW()`);
  values.push(id, ownerId);

  const sql = `
    UPDATE agreements
    SET ${updates.join(', ')}
    WHERE id = $${idx++} AND owner_id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function getAgreementDeposits(agreementId, ownerId) {
  const agRes = await query(
    `SELECT id, owner_id, unit_id, tenant_id FROM agreements WHERE id = $1 AND owner_id = $2`,
    [agreementId, ownerId]
  );
  if (agRes.rows.length === 0) return null;

  const txnRes = await query(
    `SELECT 
      dt.id,
      dt.agreement_id,
      dt.kind,
      dt.txn,
      dt.amount,
      dt.invoice_id,
      dt.note,
      dt.txn_date,
      dt.created_at,
      u.name as created_by_name,
      inv.invoice_no
     FROM deposit_transactions dt
     LEFT JOIN users u ON u.id = dt.created_by
     LEFT JOIN invoices inv ON inv.id = dt.invoice_id
     WHERE dt.agreement_id = $1
     ORDER BY dt.txn_date DESC, dt.id DESC`,
    [agreementId]
  );

  let advanceReceived = 0, advanceAdjusted = 0, advanceRefunded = 0;
  let securityReceived = 0, securityDeducted = 0, securityRefunded = 0;

  txnRes.rows.forEach((r) => {
    const amt = Number(r.amount) || 0;
    if (r.kind === 'ADVANCE_RENT') {
      if (r.txn === 'RECEIVED') advanceReceived += amt;
      else if (r.txn === 'ADJUSTED') advanceAdjusted += amt;
      else if (r.txn === 'REFUNDED') advanceRefunded += amt;
    } else if (r.kind === 'SECURITY') {
      if (r.txn === 'RECEIVED') securityReceived += amt;
      else if (r.txn === 'DEDUCTED') securityDeducted += amt;
      else if (r.txn === 'REFUNDED') securityRefunded += amt;
    }
  });

  const advanceBalance = advanceReceived - advanceAdjusted - advanceRefunded;
  const securityBalance = securityReceived - securityDeducted - securityRefunded;

  return {
    agreement_id: Number(agreementId),
    summary: {
      advance_rent: {
        received: advanceReceived,
        adjusted: advanceAdjusted,
        refunded: advanceRefunded,
        balance: advanceBalance,
      },
      security_deposit: {
        received: securityReceived,
        deducted: securityDeducted,
        refunded: securityRefunded,
        balance: securityBalance,
      },
      total_balance: advanceBalance + securityBalance,
    },
    transactions: txnRes.rows,
  };
}

async function addDepositTransaction(ownerId, userId, agreementId, { kind, txn, amount, note, txn_date }) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock agreement row for update
    const agRes = await client.query(
      `SELECT id, owner_id FROM agreements WHERE id = $1 AND owner_id = $2 FOR UPDATE`,
      [agreementId, ownerId]
    );
    if (agRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Agreement not found in your workspace' };
    }

    const numAmount = Number(amount);
    if (numAmount <= 0) {
      throw { statusCode: 400, message: 'Deposit amount must be greater than zero' };
    }

    // 2. If refund or deduction, verify available balance
    if (txn === 'REFUNDED' || txn === 'DEDUCTED') {
      const summaryRes = await client.query(
        `SELECT 
          kind,
          txn,
          SUM(amount) as total_amount
         FROM deposit_transactions
         WHERE agreement_id = $1 AND kind = $2
         GROUP BY kind, txn`,
        [agreementId, kind]
      );

      let received = 0, adjusted = 0, deducted = 0, refunded = 0;
      summaryRes.rows.forEach((r) => {
        const amt = Number(r.total_amount) || 0;
        if (r.txn === 'RECEIVED') received += amt;
        else if (r.txn === 'ADJUSTED') adjusted += amt;
        else if (r.txn === 'DEDUCTED') deducted += amt;
        else if (r.txn === 'REFUNDED') refunded += amt;
      });

      const currentBalance = (kind === 'ADVANCE_RENT')
        ? received - adjusted - refunded
        : received - deducted - refunded;

      if (numAmount > currentBalance) {
        const depositLabel = kind === 'ADVANCE_RENT' ? 'Advance Rent' : 'Security Deposit';
        throw {
          statusCode: 400,
          message: `Cannot refund ৳ ${numAmount.toFixed(2)}. Available ${depositLabel} balance is only ৳ ${currentBalance.toFixed(2)}.`,
        };
      }
    }

    // 3. Insert into deposit_transactions
    const insRes = await client.query(
      `INSERT INTO deposit_transactions (
        agreement_id, kind, txn, amount, note, txn_date, created_by
      ) VALUES ($1, $2, $3, $4, $5, COALESCE($6, CURRENT_DATE), $7)
      RETURNING *`,
      [agreementId, kind, txn, numAmount, note || null, txn_date || null, userId]
    );

    // 4. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'DEPOSIT_TRANSACTION', 'deposit_transactions', $3, $4)`,
      [
        ownerId,
        userId,
        insRes.rows[0].id,
        JSON.stringify({ agreement_id: agreementId, kind, txn, amount: numAmount, note }),
      ]
    );

    await client.query('COMMIT');
    return insRes.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function executeMoveOutSettlement({
  owner_id,
  user_id,
  agreement_id,
  move_out_date,
  termination_reason,
  damages = [],
  create_make_ready = false,
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock agreement
    const agRes = await client.query(
      `SELECT a.*, u.unit_no, u.building_id, t.full_name as tenant_name
       FROM agreements a
       JOIN units u ON u.id = a.unit_id
       JOIN tenants t ON t.id = a.tenant_id
       WHERE a.id = $1 AND a.owner_id = $2
       FOR UPDATE OF a`,
      [agreement_id, owner_id]
    );

    if (agRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Agreement not found in your workspace' };
    }

    const ag = agRes.rows[0];

    if (ag.status !== 'ACTIVE') {
      throw {
        statusCode: 400,
        message: `Cannot execute move-out settlement: agreement is already ${ag.status}`,
      };
    }

    // 2. Fetch all unpaid or partial invoices for this agreement
    const invRes = await client.query(
      `SELECT id, invoice_no, total, paid_amount, (total - paid_amount) as due_amount, status, billing_month
       FROM invoices
       WHERE agreement_id = $1 AND owner_id = $2 AND status IN ('UNPAID', 'PARTIAL')
       ORDER BY billing_month ASC, id ASC
       FOR UPDATE`,
      [agreement_id, owner_id]
    );

    const unpaidInvoices = invRes.rows;
    let remainingDues = unpaidInvoices.reduce((sum, inv) => sum + Number(inv.due_amount), 0);
    const initialTotalDues = remainingDues;

    // 3. Compute available deposits
    const depRes = await client.query(
      `SELECT kind, txn, SUM(amount) as sum_amt
       FROM deposit_transactions
       WHERE agreement_id = $1
       GROUP BY kind, txn`,
      [agreement_id]
    );

    let advRec = 0, advAdj = 0, advRef = 0;
    let secRec = 0, secDed = 0, secRef = 0;

    depRes.rows.forEach((r) => {
      const amt = Number(r.sum_amt) || 0;
      if (r.kind === 'ADVANCE_RENT') {
        if (r.txn === 'RECEIVED') advRec += amt;
        else if (r.txn === 'ADJUSTED') advAdj += amt;
        else if (r.txn === 'REFUNDED') advRef += amt;
      } else if (r.kind === 'SECURITY') {
        if (r.txn === 'RECEIVED') secRec += amt;
        else if (r.txn === 'DEDUCTED') secDed += amt;
        else if (r.txn === 'REFUNDED') secRef += amt;
      }
    });

    let advanceBalance = Math.max(0, advRec - advAdj - advRef);
    let securityBalance = Math.max(0, secRec - secDed - secRef);
    const initialAdvanceBalance = advanceBalance;
    const initialSecurityBalance = securityBalance;

    // 4. Damages calculation
    const totalDamages = (damages || []).reduce((sum, d) => sum + Number(d.amount), 0);

    // 5. Settlement Execution (Strict Sequence)
    const getNextSettlementReceiptNo = async (yyyymm) => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('seq_receipt_' || $1))`, [yyyymm]);
      const prefix = `REC-${yyyymm}-`;
      const lastRes = await client.query(
        `SELECT receipt_no FROM payments WHERE receipt_no LIKE $1 ORDER BY id DESC LIMIT 1`,
        [`${prefix}%`]
      );
      let seq = 1;
      if (lastRes.rows.length > 0) {
        const parts = String(lastRes.rows[0].receipt_no || '').split('-');
        const lastSeq = parseInt(parts[2], 10);
        if (!isNaN(lastSeq)) seq = lastSeq + 1;
      }
      return `${prefix}${String(seq).padStart(4, '0')}`;
    };
    const { formatDhakaDate } = require('../../utils/dateDhaka');
    const moveOutYyyymm = formatDhakaDate(move_out_date || new Date()).replace(/-/g, '').slice(0, 6);

    // Step A: Adjust Advance Rent against unpaid invoice dues
    const advDuesApplied = Math.round(Math.min(advanceBalance, remainingDues) * 100) / 100;
    if (advDuesApplied > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'ADVANCE_RENT', 'ADJUSTED', $2, 'Applied to outstanding invoice dues at move-out', $3, $4)`,
        [agreement_id, advDuesApplied, move_out_date, user_id]
      );
      advanceBalance = Math.round((advanceBalance - advDuesApplied) * 100) / 100;
      remainingDues = Math.round((remainingDues - advDuesApplied) * 100) / 100;

      // Apply to invoices and record payment receipts
      let toApply = advDuesApplied;
      for (const inv of unpaidInvoices) {
        if (toApply <= 0) break;
        const d = Math.round(Number(inv.due_amount) * 100) / 100;
        if (d <= 0) continue;
        const p = Math.round(Math.min(toApply, d) * 100) / 100;
        if (p <= 0) continue;

        const newPaid = Math.round((Number(inv.paid_amount) + p) * 100) / 100;
        const invStatus = newPaid >= Number(inv.total) - 0.001 ? 'PAID' : 'PARTIAL';
        await client.query(
          `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
          [newPaid, invStatus, inv.id]
        );

        const receiptNo = await getNextSettlementReceiptNo(moveOutYyyymm);
        await client.query(
          `INSERT INTO payments (
            owner_id, invoice_id, tenant_id, receipt_no, amount, method, paid_on, received_by, note
          ) VALUES ($1, $2, $3, $4, $5, 'ADVANCE_ADJUST', $6, $7, $8)`,
          [
            owner_id,
            inv.id,
            ag.tenant_id,
            receiptNo,
            p,
            move_out_date,
            user_id,
            'Advance rent adjusted at move-out settlement',
          ]
        );

        inv.paid_amount = newPaid;
        inv.due_amount = Math.round((d - p) * 100) / 100;
        toApply = Math.round((toApply - p) * 100) / 100;
      }
    }

    // Step B: Deduct from Security Deposit for remaining invoice dues
    const secDuesApplied = Math.round(Math.min(securityBalance, remainingDues) * 100) / 100;
    if (secDuesApplied > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'SECURITY', 'DEDUCTED', $2, 'Deducted for unpaid invoice dues at move-out', $3, $4)`,
        [agreement_id, secDuesApplied, move_out_date, user_id]
      );
      securityBalance = Math.round((securityBalance - secDuesApplied) * 100) / 100;
      remainingDues = Math.round((remainingDues - secDuesApplied) * 100) / 100;

      // Apply to invoices and record payment receipts
      let toApply = secDuesApplied;
      for (const inv of unpaidInvoices) {
        if (toApply <= 0) break;
        const d = Math.round(Number(inv.due_amount) * 100) / 100;
        if (d <= 0) continue;
        const p = Math.round(Math.min(toApply, d) * 100) / 100;
        if (p <= 0) continue;

        const newPaid = Math.round((Number(inv.paid_amount) + p) * 100) / 100;
        const invStatus = newPaid >= Number(inv.total) - 0.001 ? 'PAID' : 'PARTIAL';
        await client.query(
          `UPDATE invoices SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3`,
          [newPaid, invStatus, inv.id]
        );

        const receiptNo = await getNextSettlementReceiptNo(moveOutYyyymm);
        await client.query(
          `INSERT INTO payments (
            owner_id, invoice_id, tenant_id, receipt_no, amount, method, paid_on, received_by, note
          ) VALUES ($1, $2, $3, $4, $5, 'SECURITY_ADJUST', $6, $7, $8)`,
          [
            owner_id,
            inv.id,
            ag.tenant_id,
            receiptNo,
            p,
            move_out_date,
            user_id,
            'Security deposit deducted for unpaid dues at move-out settlement',
          ]
        );

        inv.paid_amount = newPaid;
        inv.due_amount = Math.round((d - p) * 100) / 100;
        toApply = Math.round((toApply - p) * 100) / 100;
      }
    }

    // Step C: Deduct damages/repairs from remaining security deposit
    const secDamagesDeducted = Math.min(securityBalance, totalDamages);
    if (secDamagesDeducted > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'SECURITY', 'DEDUCTED', $2, $3, $4, $5)`,
        [
          agreement_id,
          secDamagesDeducted,
          `Damage and repair deductions at move-out: ${damages.map((d) => d.description).join(', ')}`,
          move_out_date,
          user_id,
        ]
      );
      securityBalance -= secDamagesDeducted;
    }
    const uncoveredDamages = totalDamages - secDamagesDeducted;

    // Step D: Calculate final net refund or tenant payable
    const advanceRefund = advanceBalance;
    const securityRefund = securityBalance;
    const totalRefund = advanceRefund + securityRefund;

    if (advanceRefund > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'ADVANCE_RENT', 'REFUNDED', $2, 'Final move-out advance rent refund', $3, $4)`,
        [agreement_id, advanceRefund, move_out_date, user_id]
      );
    }

    if (securityRefund > 0) {
      await client.query(
        `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
         VALUES ($1, 'SECURITY', 'REFUNDED', $2, 'Final move-out security deposit refund', $3, $4)`,
        [agreement_id, securityRefund, move_out_date, user_id]
      );
    }

    const tenantPayable = remainingDues + uncoveredDamages;

    // 6. Terminate agreement
    await client.query(
      `UPDATE agreements 
       SET status = 'TERMINATED', terminated_at = $1, termination_reason = $2, updated_at = NOW() 
       WHERE id = $3`,
      [move_out_date, termination_reason, agreement_id]
    );

    // 7. Update Unit: flip to MAINTENANCE (if make-ready requested) or VACANT, set vacant_since
    const targetUnitStatus = create_make_ready ? 'MAINTENANCE' : 'VACANT';
    await client.query(
      `UPDATE units 
       SET status = $2, vacant_since = $1, updated_at = NOW() 
       WHERE id = $3`,
      [move_out_date, targetUnitStatus, ag.unit_id]
    );

    // 7b. Optional Make-Ready maintenance task for unit turnaround
    let makeReadyTicket = null;
    if (create_make_ready) {
      const damageSummary =
        damages && damages.length > 0
          ? ` Recorded damages: ${damages.map((d) => `${d.description} (BDT ${Number(d.amount).toLocaleString('en-IN')})`).join(', ')}.`
          : '';
      const ticketRes = await client.query(
        `INSERT INTO maintenance_requests (
           owner_id, building_id, unit_id, raised_by, title, description, category, priority, status
         ) VALUES ($1, $2, $3, $4, $5, $6, 'Make Ready', 'HIGH', 'OPEN')
         RETURNING *`,
        [
          owner_id,
          ag.building_id,
          ag.unit_id,
          user_id,
          `Make Ready: Unit ${ag.unit_no} Turnaround`,
          `Turnaround inspection and make-ready prep following move-out of ${ag.tenant_name} on ${move_out_date}.${damageSummary}`,
        ]
      );
      makeReadyTicket = ticketRes.rows[0] || null;

      // Notify active managers with maintenance.manage permission
      const mgrRes = await client.query(
        `SELECT u.id
         FROM users u
         JOIN user_permissions up ON up.user_id = u.id
         JOIN permissions p ON p.id = up.permission_id
         WHERE u.owner_id = $1 AND u.role = 'MANAGER' AND u.is_active = TRUE AND p.code = 'maintenance.manage'`,
        [owner_id]
      );
      for (const mgr of mgrRes.rows) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, link)
           VALUES ($1, $2, $3, $4)`,
          [
            mgr.id,
            `Make Ready Task: Unit ${ag.unit_no}`,
            `Unit ${ag.unit_no} was moved to Maintenance after move-out of ${ag.tenant_name}. Please prepare for the next tenant.`,
            '/operations/maintenance',
          ]
        );
      }
    }

    // 8. Check tenant other active agreements
    const otherAgCheck = await client.query(
      `SELECT COUNT(*) as cnt FROM agreements WHERE tenant_id = $1 AND owner_id = $2 AND status = 'ACTIVE' AND id != $3`,
      [ag.tenant_id, owner_id, agreement_id]
    );
    if (parseInt(otherAgCheck.rows[0].cnt, 10) === 0) {
      await client.query(`UPDATE tenants SET status = 'FORMER', updated_at = NOW() WHERE id = $1`, [ag.tenant_id]);
    }

    // 9. Log activity
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'MOVE_OUT_SETTLEMENT', 'agreements', $3, $4)`,
      [
        owner_id,
        user_id,
        agreement_id,
        JSON.stringify({
          unit_no: ag.unit_no,
          tenant_name: ag.tenant_name,
          move_out_date,
          initial_dues: initialTotalDues,
          initial_advance: initialAdvanceBalance,
          initial_security: initialSecurityBalance,
          advance_dues_applied: advDuesApplied,
          security_dues_applied: secDuesApplied,
          damages: totalDamages,
          damages_deducted: secDamagesDeducted,
          damages_items: damages || [],
          net_refund: totalRefund,
          tenant_payable: tenantPayable,
          unit_status: targetUnitStatus,
          create_make_ready: Boolean(create_make_ready),
          make_ready_ticket_id: makeReadyTicket?.id || null,
        }),
      ]
    );

    await client.query('COMMIT');

    return {
      agreement_id,
      unit_no: ag.unit_no,
      unit_status: targetUnitStatus,
      make_ready_ticket: makeReadyTicket,
      tenant_name: ag.tenant_name,
      move_out_date,
      termination_reason,
      summary: {
        initial_dues: initialTotalDues,
        initial_advance: initialAdvanceBalance,
        initial_security: initialSecurityBalance,
        advance_dues_applied: advDuesApplied,
        security_dues_applied: secDuesApplied,
        damages_claimed: totalDamages,
        damages_deducted: secDamagesDeducted,
        uncovered_damages: uncoveredDamages,
        remaining_unpaid_dues: remainingDues,
        advance_refunded: advanceRefund,
        security_refunded: securityRefund,
        total_refund_to_tenant: totalRefund,
        total_payable_by_tenant: tenantPayable,
      },
      damages,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Execute Agreement Renewal in an atomic transaction (AP-17)
 */
async function executeRenewalTransaction({
  owner_id,
  user_id,
  agreement_id,
  new_start_date,
  new_end_date,
  monthly_rent,
  service_charge,
  due_day,
  grace_days,
  late_fee_type,
  late_fee_value,
  annual_increment_percent,
  carry_deposits = true,
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Fetch and lock old agreement
    const agRes = await client.query(
      `SELECT a.*, u.unit_no, t.full_name as tenant_name, t.user_id as tenant_user_id
       FROM agreements a
       JOIN units u ON u.id = a.unit_id
       JOIN tenants t ON t.id = a.tenant_id
       WHERE a.id = $1 AND a.owner_id = $2
       FOR UPDATE OF a`,
      [agreement_id, owner_id]
    );

    if (agRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Agreement not found in your workspace' };
    }

    const oldAg = agRes.rows[0];

    if (oldAg.status === 'TERMINATED') {
      throw {
        statusCode: 400,
        message: 'Cannot renew a terminated lease agreement.',
      };
    }

    // 2. Compute renewed rent applying annual_increment_percent if monthly_rent not provided
    const incPercent = annual_increment_percent !== undefined && annual_increment_percent !== null
      ? Number(annual_increment_percent)
      : Number(oldAg.annual_increment_percent || 0);

    let finalRent;
    if (monthly_rent !== undefined && monthly_rent !== null && monthly_rent !== '') {
      finalRent = Number(monthly_rent);
    } else {
      // Annual increment: new rent = old rent * (1 + increment / 100)
      finalRent = Math.round(Number(oldAg.monthly_rent) * (1 + incPercent / 100) * 100) / 100;
    }

    if (finalRent <= 0) {
      throw { statusCode: 400, message: 'Monthly rent must be greater than zero' };
    }

    // 3. Compute date range using Asia/Dhaka safe calendar math
    const { addDaysToDateStr, addYearsToDateStr, formatDhakaDate } = require('../../utils/dateDhaka');
    let startDate = new_start_date ? formatDhakaDate(new_start_date) : addDaysToDateStr(oldAg.end_date, 1);
    let endDate = new_end_date ? formatDhakaDate(new_end_date) : addYearsToDateStr(startDate, 1, -1);

    if (startDate >= endDate) {
      throw { statusCode: 400, message: 'Renewal end date must be after start date' };
    }

    // 4. Ensure no conflicting ACTIVE agreement on unit
    const conflictCheck = await client.query(
      `SELECT id FROM agreements WHERE unit_id = $1 AND status = 'ACTIVE' AND id != $2`,
      [oldAg.unit_id, agreement_id]
    );
    if (conflictCheck.rows.length > 0) {
      throw {
        statusCode: 409,
        message: 'Conflict: An active agreement already exists for this unit.',
      };
    }

    // 5. Mark old agreement as EXPIRED
    await client.query(
      `UPDATE agreements SET status = 'EXPIRED', updated_at = NOW() WHERE id = $1`,
      [agreement_id]
    );

    // 6. Insert new renewed agreement
    const newAgSql = `
      INSERT INTO agreements (
        owner_id, tenant_id, unit_id, start_date, end_date,
        monthly_rent, service_charge, due_day, grace_days,
        late_fee_type, late_fee_value, annual_increment_percent,
        advance_months, security_deposit, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'ACTIVE'
      ) RETURNING *;
    `;

    const finalServiceCharge = service_charge !== undefined ? Number(service_charge) : Number(oldAg.service_charge || 0);
    const finalDueDay = due_day !== undefined ? Number(due_day) : Number(oldAg.due_day || 10);
    const finalGraceDays = grace_days !== undefined ? Number(grace_days) : Number(oldAg.grace_days || 0);
    const finalLateFeeType = late_fee_type || oldAg.late_fee_type || 'NONE';
    const finalLateFeeVal = late_fee_value !== undefined ? Number(late_fee_value) : Number(oldAg.late_fee_value || 0);

    const newAgRes = await client.query(newAgSql, [
      owner_id,
      oldAg.tenant_id,
      oldAg.unit_id,
      startDate,
      endDate,
      finalRent,
      finalServiceCharge,
      finalDueDay,
      finalGraceDays,
      finalLateFeeType,
      finalLateFeeVal,
      incPercent,
      0, // advance months for new period handled by deposit rollover
      0, // security deposit handled by deposit rollover
    ]);

    const newAg = newAgRes.rows[0];

    // 7. Carry forward utility bill assignments
    const oldBillsRes = await client.query(
      `SELECT bill_type_id, override_amount FROM agreement_bills WHERE agreement_id = $1`,
      [agreement_id]
    );
    for (const b of oldBillsRes.rows) {
      await client.query(
        `INSERT INTO agreement_bills (agreement_id, bill_type_id, override_amount)
         VALUES ($1, $2, $3)
         ON CONFLICT (agreement_id, bill_type_id) DO NOTHING`,
        [newAg.id, b.bill_type_id, b.override_amount]
      );
    }

    // 8. Carry forward deposit balances if requested
    let advanceCarried = 0;
    let securityCarried = 0;
    if (carry_deposits) {
      const depRes = await client.query(
        `SELECT kind, txn, SUM(amount) as sum_amt
         FROM deposit_transactions
         WHERE agreement_id = $1
         GROUP BY kind, txn`,
        [agreement_id]
      );

      let advRec = 0, advAdj = 0, advRef = 0;
      let secRec = 0, secDed = 0, secRef = 0;

      depRes.rows.forEach((r) => {
        const amt = Number(r.sum_amt) || 0;
        if (r.kind === 'ADVANCE_RENT') {
          if (r.txn === 'RECEIVED') advRec += amt;
          else if (r.txn === 'ADJUSTED') advAdj += amt;
          else if (r.txn === 'REFUNDED') advRef += amt;
        } else if (r.kind === 'SECURITY') {
          if (r.txn === 'RECEIVED') secRec += amt;
          else if (r.txn === 'DEDUCTED') secDed += amt;
          else if (r.txn === 'REFUNDED') secRef += amt;
        }
      });

      advanceCarried = Math.max(0, advRec - advAdj - advRef);
      securityCarried = Math.max(0, secRec - secDed - secRef);

      if (advanceCarried > 0) {
        // Roll over advance
        await client.query(
          `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
           VALUES ($1, 'ADVANCE_RENT', 'ADJUSTED', $2, $3, $4, $5)`,
          [agreement_id, advanceCarried, `Carried forward to renewed lease #${newAg.id}`, startDate, user_id]
        );
        await client.query(
          `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
           VALUES ($1, 'ADVANCE_RENT', 'RECEIVED', $2, $3, $4, $5)`,
          [newAg.id, advanceCarried, `Carried over from lease #${agreement_id}`, startDate, user_id]
        );
      }

      if (securityCarried > 0) {
        // Roll over security deposit
        await client.query(
          `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
           VALUES ($1, 'SECURITY', 'DEDUCTED', $2, $3, $4, $5)`,
          [agreement_id, securityCarried, `Carried forward to renewed lease #${newAg.id}`, startDate, user_id]
        );
        await client.query(
          `INSERT INTO deposit_transactions (agreement_id, kind, txn, amount, note, txn_date, created_by)
           VALUES ($1, 'SECURITY', 'RECEIVED', $2, $3, $4, $5)`,
          [newAg.id, securityCarried, `Carried over from lease #${agreement_id}`, startDate, user_id]
        );
      }
    }

    // 9. Ensure unit remains OCCUPIED
    await client.query(
      `UPDATE units SET status = 'OCCUPIED', vacant_since = NULL, updated_at = NOW() WHERE id = $1`,
      [oldAg.unit_id]
    );

    // 10. Record activity log
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'LEASE_RENEWED', 'agreements', $3, $4)`,
      [
        owner_id,
        user_id,
        newAg.id,
        JSON.stringify({
          previous_agreement_id: agreement_id,
          unit_no: oldAg.unit_no,
          tenant_name: oldAg.tenant_name,
          old_rent: Number(oldAg.monthly_rent),
          new_rent: finalRent,
          annual_increment_percent: incPercent,
          advance_carried: advanceCarried,
          security_carried: securityCarried,
        }),
      ]
    );

    // 11. Create In-App Notification
    await client.query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        owner_id,
        `Lease Renewed: Unit ${oldAg.unit_no}`,
        `Agreement for ${oldAg.tenant_name} (Unit ${oldAg.unit_no}) has been renewed at ৳${finalRent}/mo until ${endDate}.`,
        `/agreements/${newAg.id}`,
      ]
    );

    if (oldAg.tenant_user_id) {
      await client.query(
        `INSERT INTO notifications (user_id, title, message, link)
         VALUES ($1, $2, $3, $4)`,
        [
          oldAg.tenant_user_id,
          `Lease Renewed: Unit ${oldAg.unit_no}`,
          `Your lease for Unit ${oldAg.unit_no} has been renewed at ৳${finalRent}/mo until ${endDate}.`,
          `/portal/dashboard`,
        ]
      );
    }

    await client.query('COMMIT');

    return {
      previous_agreement_id: agreement_id,
      new_agreement: newAg,
      rent_details: {
        previous_rent: Number(oldAg.monthly_rent),
        new_rent: finalRent,
        annual_increment_percent: incPercent,
      },
      deposits_carried: {
        advance: advanceCarried,
        security: securityCarried,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Query active agreements for automated expiry checking and reminders
 */
async function getAgreementsForExpiryMonitoring(ownerId = null) {
  let where = `WHERE a.status = 'ACTIVE'`;
  const params = [];
  if (ownerId) {
    where += ` AND a.owner_id = $1`;
    params.push(ownerId);
  }

  const sql = `
    SELECT 
      a.id, a.owner_id, a.tenant_id, a.unit_id, a.start_date, a.end_date, a.monthly_rent, a.status,
      (a.end_date - CURRENT_DATE) as days_left,
      t.full_name as tenant_name, t.user_id as tenant_user_id,
      u.unit_no,
      b.name as building_name
    FROM agreements a
    JOIN tenants t ON t.id = a.tenant_id
    JOIN units u ON u.id = a.unit_id
    JOIN buildings b ON b.id = u.building_id
    ${where}
    ORDER BY a.end_date ASC;
  `;
  const res = await query(sql, params);
  return res.rows;
}

async function getMoveOutSettlementData(id, ownerId) {
  const agreement = await findAgreementById(id, ownerId);
  if (!agreement) return null;

  const [txnsRes, logRes, unpaidRes] = await Promise.all([
    query(
      `SELECT id, kind, txn, amount, note, txn_date, created_at
       FROM deposit_transactions
       WHERE agreement_id = $1
       ORDER BY txn_date ASC, id ASC`,
      [id]
    ),
    query(
      `SELECT details, created_at
       FROM activity_logs
       WHERE owner_id = $1 AND entity = 'agreements' AND entity_id = $2 AND action = 'MOVE_OUT_SETTLEMENT'
       ORDER BY created_at DESC
       LIMIT 1`,
      [ownerId, id]
    ),
    query(
      `SELECT invoice_no, billing_month, total, paid_amount, (total - paid_amount) AS due_amount, status
       FROM invoices
       WHERE agreement_id = $1 AND owner_id = $2 AND status IN ('UNPAID', 'PARTIAL')
       ORDER BY billing_month ASC, id ASC`,
      [id, ownerId]
    ),
  ]);

  let logDetails = logRes.rows[0]?.details || null;
  if (typeof logDetails === 'string') {
    try {
      logDetails = JSON.parse(logDetails);
    } catch (_) {
      logDetails = null;
    }
  }

  const txns = txnsRes.rows || [];
  let secReceived = 0;
  let secDuesDeducted = 0;
  let secDamagesDeducted = 0;
  let secRefunded = 0;
  let advReceived = 0;
  let advDuesAdjusted = 0;
  let advRefunded = 0;
  const fallbackDamageNotes = [];

  for (const t of txns) {
    const amt = Number(t.amount) || 0;
    const note = String(t.note || '').toLowerCase();
    if (t.kind === 'SECURITY') {
      if (t.txn === 'RECEIVED') secReceived += amt;
      else if (t.txn === 'REFUNDED') secRefunded += amt;
      else if (t.txn === 'DEDUCTED') {
        if (note.includes('damage') || note.includes('repair') || note.includes('cleaning')) {
          secDamagesDeducted += amt;
          if (t.note) fallbackDamageNotes.push({ description: t.note, amount: amt });
        } else {
          secDuesDeducted += amt;
        }
      }
    } else if (t.kind === 'ADVANCE_RENT') {
      if (t.txn === 'RECEIVED') advReceived += amt;
      else if (t.txn === 'REFUNDED') advRefunded += amt;
      else if (t.txn === 'ADJUSTED' && note.includes('move-out')) {
        advDuesAdjusted += amt;
      }
    }
  }

  const unpaidInvoices = unpaidRes.rows || [];
  const unpaidSum = unpaidInvoices.reduce((s, r) => s + (Number(r.due_amount) || 0), 0);

  const securityDepositHeld =
    logDetails?.initial_security !== undefined
      ? Number(logDetails.initial_security)
      : secReceived || secDuesDeducted + secDamagesDeducted + secRefunded;

  const advanceRentBalance =
    logDetails?.initial_advance !== undefined
      ? Number(logDetails.initial_advance)
      : advDuesAdjusted + advRefunded + Math.max(0, Number(agreement.advance_balance || 0));

  const unpaidInvoicesDeducted =
    logDetails?.advance_dues_applied !== undefined || logDetails?.security_dues_applied !== undefined
      ? (Number(logDetails?.advance_dues_applied) || 0) + (Number(logDetails?.security_dues_applied) || 0)
      : advDuesAdjusted + secDuesDeducted;

  const damagesClaimed =
    logDetails?.damages !== undefined ? Number(logDetails.damages) : secDamagesDeducted;

  const damagesDeducted =
    logDetails?.damages_deducted !== undefined
      ? Number(logDetails.damages_deducted)
      : secDamagesDeducted;

  const damagesItems =
    Array.isArray(logDetails?.damages_items) && logDetails.damages_items.length > 0
      ? logDetails.damages_items
      : fallbackDamageNotes;

  const netRefund =
    logDetails?.net_refund !== undefined
      ? Number(logDetails.net_refund)
      : advRefunded + secRefunded;

  const balanceDueFromTenant =
    logDetails?.tenant_payable !== undefined
      ? Number(logDetails.tenant_payable)
      : unpaidSum;

  return {
    agreement_id: agreement.id,
    workspace_name: agreement.workspace_name || 'HomeBase',
    building_id: agreement.building_id,
    building_name: agreement.building_name,
    building_address: agreement.building_address,
    unit_id: agreement.unit_id,
    unit_no: agreement.unit_no,
    floor_no: agreement.floor_no,
    floor_label: agreement.floor_label,
    landlord_name: agreement.landlord_name,
    landlord_phone: agreement.landlord_phone,
    landlord_email: agreement.landlord_email,
    tenant_id: agreement.tenant_id,
    tenant_name: agreement.tenant_name,
    tenant_phone: agreement.tenant_phone,
    tenant_email: agreement.tenant_email,
    tenant_nid: agreement.tenant_nid,
    start_date: agreement.start_date,
    end_date: agreement.end_date,
    move_out_date: agreement.terminated_at || logDetails?.move_out_date || new Date().toISOString().slice(0, 10),
    termination_reason: agreement.termination_reason || 'Lease terminated',
    security_deposit_held: securityDepositHeld,
    advance_rent_balance: advanceRentBalance,
    unpaid_invoices_deducted: unpaidInvoicesDeducted,
    damages_claimed: damagesClaimed,
    damages_deducted: damagesDeducted,
    damages_items: damagesItems,
    net_refund_to_tenant: netRefund,
    balance_due_from_tenant: balanceDueFromTenant,
    unpaid_invoices: unpaidInvoices,
  };
}

module.exports = {
  listAgreements,
  findAgreementById,
  executeMoveInTransaction,
  updateAgreement,
  getAgreementDeposits,
  addDepositTransaction,
  executeMoveOutSettlement,
  getMoveOutSettlementData,
  executeRenewalTransaction,
  getAgreementsForExpiryMonitoring,
};

