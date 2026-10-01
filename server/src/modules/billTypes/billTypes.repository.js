const { query, getClient } = require('../../config/db');

async function ensureDefaultBillTypes(ownerId) {
  const check = await query(`SELECT COUNT(*) as cnt FROM bill_types WHERE owner_id = $1`, [ownerId]);
  if (parseInt(check.rows[0].cnt, 10) === 0) {
    const defaults = [
      { name: 'Electricity', calc: 'METERED', default_amount: 12.50, fixed_service_charge: 100.00, is_system: true },
      { name: 'Water', calc: 'FIXED', default_amount: 500.00, fixed_service_charge: 0.00, is_system: true },
      { name: 'Gas', calc: 'FIXED', default_amount: 1080.00, fixed_service_charge: 0.00, is_system: true },
      { name: 'Garbage', calc: 'FIXED', default_amount: 150.00, fixed_service_charge: 0.00, is_system: false },
      { name: 'Internet', calc: 'FIXED', default_amount: 1000.00, fixed_service_charge: 0.00, is_system: false },
    ];

    for (const d of defaults) {
      await query(
        `INSERT INTO bill_types (owner_id, name, calc, default_amount, fixed_service_charge, is_system, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         ON CONFLICT (owner_id, name) DO NOTHING`,
        [ownerId, d.name, d.calc, d.default_amount, d.fixed_service_charge, d.is_system]
      );
    }
  }
}

async function listBillTypes(ownerId) {
  await ensureDefaultBillTypes(ownerId);
  const sql = `
    SELECT 
      bt.*,
      (SELECT COUNT(*) FROM agreement_bills ab WHERE ab.bill_type_id = bt.id) as active_lease_count
    FROM bill_types bt
    WHERE bt.owner_id = $1
    ORDER BY bt.is_system DESC, bt.name ASC;
  `;
  const res = await query(sql, [ownerId]);
  return res.rows;
}

async function findBillTypeById(id, ownerId) {
  const sql = `SELECT * FROM bill_types WHERE id = $1 AND owner_id = $2`;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function findBillTypeByName(name, ownerId) {
  const sql = `SELECT * FROM bill_types WHERE LOWER(name) = LOWER($1) AND owner_id = $2`;
  const res = await query(sql, [name, ownerId]);
  return res.rows[0] || null;
}

async function createBillType(ownerId, data) {
  const sql = `
    INSERT INTO bill_types (owner_id, name, calc, default_amount, fixed_service_charge, is_system, is_active)
    VALUES ($1, $2, $3, $4, $5, FALSE, COALESCE($6, TRUE))
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.name,
    data.calc,
    data.default_amount || 0,
    data.fixed_service_charge || 0,
    data.is_active !== undefined ? data.is_active : true,
  ]);
  return res.rows[0];
}

async function updateBillType(id, ownerId, data) {
  const updates = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  if (updates.length === 0) return findBillTypeById(id, ownerId);

  values.push(id, ownerId);
  const sql = `
    UPDATE bill_types
    SET ${updates.join(', ')}
    WHERE id = $${idx++} AND owner_id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function deleteBillType(id, ownerId) {
  // Check if system bill
  const existing = await findBillTypeById(id, ownerId);
  if (!existing) {
    throw { statusCode: 404, message: 'Bill type not found' };
  }
  if (existing.is_system) {
    throw { statusCode: 403, message: 'System utility bill types (Electricity, Water, Gas) cannot be deleted' };
  }

  // Check references
  const refAgCheck = await query(`SELECT COUNT(*) as cnt FROM agreement_bills WHERE bill_type_id = $1`, [id]);
  const refMeterCheck = await query(`SELECT COUNT(*) as cnt FROM meter_readings WHERE bill_type_id = $1`, [id]);

  const hasRefs = parseInt(refAgCheck.rows[0].cnt, 10) > 0 || parseInt(refMeterCheck.rows[0].cnt, 10) > 0;
  if (hasRefs) {
    throw {
      statusCode: 400,
      message: 'Cannot delete bill type that is linked to lease agreements or meter readings. Deactivate it instead.',
    };
  }

  await query(`DELETE FROM bill_types WHERE id = $1 AND owner_id = $2`, [id, ownerId]);
  return true;
}

async function getAgreementBills(agreementId, ownerId) {
  await ensureDefaultBillTypes(ownerId);
  const sql = `
    SELECT 
      bt.id as bill_type_id,
      bt.name as bill_name,
      bt.calc,
      bt.default_amount,
      bt.fixed_service_charge,
      bt.is_system,
      ab.override_amount,
      COALESCE(ab.override_amount, bt.default_amount) as effective_rate,
      (ab.agreement_id IS NOT NULL) as is_assigned
    FROM bill_types bt
    LEFT JOIN agreement_bills ab ON ab.bill_type_id = bt.id AND ab.agreement_id = $1
    WHERE bt.owner_id = $2 AND bt.is_active = TRUE
    ORDER BY bt.name ASC;
  `;
  const res = await query(sql, [agreementId, ownerId]);
  return res.rows;
}

async function updateAgreementBills(agreementId, ownerId, billsList) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Verify agreement belongs to owner
    const agRes = await client.query(
      `SELECT id FROM agreements WHERE id = $1 AND owner_id = $2`,
      [agreementId, ownerId]
    );
    if (agRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Agreement not found in your workspace' };
    }

    // 2. Clear existing agreement_bills
    await client.query(`DELETE FROM agreement_bills WHERE agreement_id = $1`, [agreementId]);

    // 3. Insert newly assigned bills
    for (const b of billsList) {
      // Validate bill_type belongs to owner
      const btCheck = await client.query(
        `SELECT id FROM bill_types WHERE id = $1 AND owner_id = $2`,
        [b.bill_type_id, ownerId]
      );
      if (btCheck.rows.length > 0) {
        await client.query(
          `INSERT INTO agreement_bills (agreement_id, bill_type_id, override_amount)
           VALUES ($1, $2, $3)`,
          [agreementId, b.bill_type_id, b.override_amount !== undefined ? b.override_amount : null]
        );
      }
    }

    await client.query('COMMIT');
    return getAgreementBills(agreementId, ownerId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  ensureDefaultBillTypes,
  listBillTypes,
  findBillTypeById,
  findBillTypeByName,
  createBillType,
  updateBillType,
  deleteBillType,
  getAgreementBills,
  updateAgreementBills,
};
