const { query, getClient } = require('../../config/db');
const { generateUniqueJoinCode } = require('../../utils/joinCode');

async function getOverviewStats() {
  const ownersRes = await query(`
    SELECT
      ol.status,
      ol.expires_at,
      ol.grace_days,
      ol.setup_fee_paid
    FROM users u
    LEFT JOIN owner_licenses ol ON ol.owner_id = u.id
    WHERE u.role = 'OWNER'
  `);

  const maintRevRes = await query(`
    SELECT COALESCE(SUM(amount), 0)::numeric(12,2) AS total_maintenance_revenue
    FROM maintenance_payments
    WHERE status = 'APPROVED'
  `);

  const pendingRevRes = await query(`
    SELECT COUNT(*)::int AS pending_payments_count
    FROM maintenance_payments
    WHERE status = 'PENDING'
  `);

  return {
    owners: ownersRes.rows,
    total_maintenance_revenue: Number(maintRevRes.rows[0]?.total_maintenance_revenue || 0),
    pending_payments_count: pendingRevRes.rows[0]?.pending_payments_count || 0,
  };
}

async function listOwnersWithLicenses() {
  const res = await query(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.phone,
      u.is_active,
      u.created_at,
      ol.id AS license_id,
      ol.workspace_name,
      ol.join_code,
      ol.logo_url,
      ol.billing_cycle,
      ol.setup_fee_paid,
      ol.maintenance_fee,
      ol.max_units,
      ol.status AS license_status,
      ol.expires_at,
      ol.grace_days,
      ol.notes,
      ol.updated_at AS license_updated_at,
      COALESCE((
        SELECT COUNT(*)::int
        FROM buildings b
        WHERE b.owner_id = u.id
      ), 0) AS building_count,
      COALESCE((
        SELECT COUNT(*)::int
        FROM units un
        JOIN buildings b ON b.id = un.building_id
        WHERE b.owner_id = u.id
      ), 0) AS unit_count
    FROM users u
    LEFT JOIN owner_licenses ol ON ol.owner_id = u.id
    WHERE u.role = 'OWNER'
    ORDER BY u.created_at DESC
  `);
  return res.rows;
}

async function createOwnerAndLicense({
  auth_user_id,
  name,
  email,
  phone,
  workspace_name,
  billing_cycle,
  setup_fee_paid,
  maintenance_fee,
  max_units,
  expires_at,
  grace_days,
  notes,
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      `INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active)
       VALUES ($1, NULL, $2, $3, $4, 'OWNER', TRUE)
       RETURNING id, auth_user_id, name, email, phone, role, is_active, created_at`,
      [auth_user_id, name, email, phone || null]
    );
    const owner = userRes.rows[0];

    const joinCode = await generateUniqueJoinCode(
      (sql, params) => client.query(sql, params),
      workspace_name || name
    );

    const licRes = await client.query(
      `INSERT INTO owner_licenses (
         owner_id, workspace_name, join_code, billing_cycle, setup_fee_paid,
         maintenance_fee, max_units, status, expires_at, grace_days, notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8, $9, $10)
       RETURNING *`,
      [
        owner.id,
        workspace_name || `${name}'s Workspace`,
        joinCode,
        billing_cycle,
        setup_fee_paid,
        maintenance_fee,
        max_units,
        expires_at,
        grace_days,
        notes || null,
      ]
    );

    // Auto-seed sensible default bill types so new Owners never land on empty dropdowns
    await client.query(
      `INSERT INTO bill_types (owner_id, name, calc, default_amount, fixed_service_charge, is_system, is_active)
       VALUES
         ($1, 'Electricity', 'METERED', 10, 0, TRUE, TRUE),
         ($1, 'Water', 'FIXED', 500, 0, TRUE, TRUE),
         ($1, 'Gas', 'FIXED', 1080, 0, TRUE, TRUE),
         ($1, 'Service Charge', 'FIXED', 2000, 0, TRUE, TRUE)
       ON CONFLICT (owner_id, name) DO NOTHING`,
      [owner.id]
    );

    // Auto-seed default expense categories
    await client.query(
      `INSERT INTO expense_categories (owner_id, name)
       VALUES
         ($1, 'Maintenance & Repairs'),
         ($1, 'Utilities'),
         ($1, 'Staff Salary'),
         ($1, 'Security & Cleaning')
       ON CONFLICT (owner_id, name) DO NOTHING`,
      [owner.id]
    );

    await client.query('COMMIT');
    return { owner, license: licRes.rows[0] };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateOwnerLicense(ownerId, fields) {
  const existingUser = await query(`SELECT id FROM users WHERE id = $1 AND role = 'OWNER'`, [ownerId]);
  if (existingUser.rows.length === 0) return null;

  const existingLic = await query(`SELECT * FROM owner_licenses WHERE owner_id = $1`, [ownerId]);
  if (existingLic.rows.length === 0) {
    const defaultExpiry = new Date();
    defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 1);
    await query(
      `INSERT INTO owner_licenses (owner_id, workspace_name, expires_at) VALUES ($1, $2, $3)`,
      [ownerId, 'Workspace', defaultExpiry.toISOString().slice(0, 10)]
    );
  }

  const allowed = [
    'workspace_name',
    'billing_cycle',
    'setup_fee_paid',
    'maintenance_fee',
    'max_units',
    'status',
    'expires_at',
    'grace_days',
    'notes',
  ];

  const updates = [];
  const values = [];
  let idx = 1;

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = $${idx++}`);
      values.push(fields[key]);
    }
  }

  if (updates.length === 0) {
    const res = await query(`SELECT * FROM owner_licenses WHERE owner_id = $1`, [ownerId]);
    return res.rows[0];
  }

  updates.push('updated_at = NOW()');
  values.push(ownerId);

  const res = await query(
    `UPDATE owner_licenses SET ${updates.join(', ')} WHERE owner_id = $${idx} RETURNING *`,
    values
  );
  return res.rows[0];
}

async function listMaintenancePayments(statusFilter = null) {
  const params = [];
  let whereSql = '';
  if (statusFilter) {
    params.push(statusFilter);
    whereSql = 'WHERE mp.status = $1';
  }

  const res = await query(
    `SELECT
       mp.*,
       u.name AS owner_name,
       u.email AS owner_email,
       u.phone AS owner_phone,
       ol.workspace_name,
       ol.expires_at AS current_expires_at,
       reviewer.name AS approved_by_name
     FROM maintenance_payments mp
     JOIN users u ON u.id = mp.owner_id
     LEFT JOIN owner_licenses ol ON ol.owner_id = mp.owner_id
     LEFT JOIN users reviewer ON reviewer.id = mp.approved_by
     ${whereSql}
     ORDER BY CASE WHEN mp.status = 'PENDING' THEN 0 ELSE 1 END, mp.created_at DESC`,
    params
  );
  return res.rows;
}

async function reviewMaintenancePayment(paymentId, adminId, { action, admin_note }) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const payRes = await client.query(
      `SELECT * FROM maintenance_payments WHERE id = $1 FOR UPDATE`,
      [paymentId]
    );
    const payment = payRes.rows[0];
    if (!payment) {
      await client.query('ROLLBACK');
      return { notFound: true };
    }
    if (payment.status !== 'PENDING') {
      await client.query('ROLLBACK');
      return { alreadyReviewed: true, payment };
    }

    const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const updatedPayRes = await client.query(
      `UPDATE maintenance_payments
       SET status = $1,
           admin_note = $2,
           approved_by = $3,
           approved_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [newStatus, admin_note || null, adminId, paymentId]
    );

    let updatedLicense = null;
    if (action === 'APPROVE') {
      const intervalStr = payment.billing_cycle === 'MONTHLY' ? '1 month' : '1 year';
      const licRes = await client.query(
        `UPDATE owner_licenses
         SET expires_at = (GREATEST(expires_at, CURRENT_DATE) + $1::interval)::date,
             status = 'ACTIVE',
             billing_cycle = $2,
             updated_at = NOW()
         WHERE owner_id = $3
         RETURNING *`,
        [intervalStr, payment.billing_cycle, payment.owner_id]
      );
      updatedLicense = licRes.rows[0] || null;
    }

    await client.query('COMMIT');
    return {
      payment: updatedPayRes.rows[0],
      license: updatedLicense,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getOverviewStats,
  listOwnersWithLicenses,
  createOwnerAndLicense,
  updateOwnerLicense,
  listMaintenancePayments,
  reviewMaintenancePayment,
};
