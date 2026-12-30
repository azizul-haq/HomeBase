const { query } = require('../../config/db');

async function getLicenseByOwnerId(ownerId) {
  const res = await query(
    `SELECT ol.*, pp.name AS plan_name, pp.slug AS plan_slug,
            pp.half_yearly_fee, pp.yearly_fee, pp.is_custom AS plan_is_custom
     FROM owner_licenses ol
     LEFT JOIN pricing_plans pp ON pp.id = ol.plan_id
     WHERE ol.owner_id = $1
     LIMIT 1`,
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

async function findLicenseByJoinCode(joinCode, excludeOwnerId = null) {
  if (excludeOwnerId !== null && excludeOwnerId !== undefined) {
    const res = await query(
      `SELECT id, owner_id, join_code FROM owner_licenses WHERE UPPER(join_code) = UPPER($1) AND owner_id != $2 LIMIT 1`,
      [joinCode, excludeOwnerId]
    );
    return res.rows[0] || null;
  }
  const res = await query(
    `SELECT id, owner_id, join_code FROM owner_licenses WHERE UPPER(join_code) = UPPER($1) LIMIT 1`,
    [joinCode]
  );
  return res.rows[0] || null;
}

async function updateJoinCode(ownerId, joinCode) {
  const res = await query(
    `UPDATE owner_licenses
     SET join_code = $1,
         updated_at = NOW()
     WHERE owner_id = $2
     RETURNING *`,
    [joinCode, ownerId]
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
  findLicenseByJoinCode,
  updateJoinCode,
  createRenewalPayment,
};
