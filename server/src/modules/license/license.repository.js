const { query } = require('../../config/db');

async function getLicenseByOwnerId(ownerId) {
  const res = await query(
    `SELECT * FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
    [ownerId]
  );
  return res.rows[0] || null;
}

async function countUnitsByOwnerId(ownerId) {
  const res = await query(
    `SELECT COUNT(*)::int AS total
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE b.owner_id = $1`,
    [ownerId]
  );
  return res.rows[0]?.total || 0;
}

async function listPaymentsByOwnerId(ownerId) {
  const res = await query(
    `SELECT id, billing_cycle, amount, payment_method, trx_id, sender_phone, status, admin_note, approved_at, created_at
     FROM maintenance_payments
     WHERE owner_id = $1
     ORDER BY created_at DESC`,
    [ownerId]
  );
  return res.rows;
}

async function updateBranding(ownerId, { workspace_name, logo_url }) {
  const res = await query(
    `UPDATE owner_licenses
     SET workspace_name = $1,
         logo_url = $2,
         updated_at = NOW()
     WHERE owner_id = $3
     RETURNING *`,
    [workspace_name, logo_url || null, ownerId]
  );
  return res.rows[0] || null;
}

async function createRenewalPayment(ownerId, { billing_cycle, amount, payment_method, trx_id, sender_phone }) {
  const res = await query(
    `INSERT INTO maintenance_payments (owner_id, billing_cycle, amount, payment_method, trx_id, sender_phone, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
     RETURNING *`,
    [ownerId, billing_cycle, amount, payment_method, trx_id.trim(), sender_phone || null]
  );
  return res.rows[0];
}

module.exports = {
  getLicenseByOwnerId,
  countUnitsByOwnerId,
  listPaymentsByOwnerId,
  updateBranding,
  createRenewalPayment,
};
