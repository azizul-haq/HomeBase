const { query, getClient } = require('../../config/db');
const { generateUniqueJoinCode } = require('../../utils/joinCode');
const { generateUniqueWorkspaceSlug } = require('../../utils/slugifyWorkspace');

async function getOverviewStats() {
  const [ownersRes, maintRevRes, pendingRevRes, pendingInqRes, footprintRes, monthlyRes, planBreakRes] =
    await Promise.all([
      query(`
        SELECT
          ol.status,
          ol.expires_at,
          ol.grace_days,
          ol.setup_fee_paid
        FROM users u
        LEFT JOIN owner_licenses ol ON ol.owner_id = u.id
        WHERE u.role = 'OWNER'
      `),
      query(`
        SELECT COALESCE(SUM(amount), 0)::numeric(12,2) AS total_maintenance_revenue
        FROM maintenance_payments
        WHERE status = 'APPROVED'
      `),
      query(`
        SELECT COUNT(*)::int AS pending_payments_count
        FROM maintenance_payments
        WHERE status = 'PENDING'
      `),
      query(`
        SELECT COUNT(*)::int AS pending_inquiries_count
        FROM setup_inquiries
        WHERE status = 'PENDING'
      `),
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM buildings) AS platform_buildings,
          (SELECT COUNT(*)::int FROM units) AS platform_units,
          (SELECT COUNT(*)::int FROM tenants WHERE status = 'ACTIVE') AS platform_tenants
      `),
      query(`
        SELECT
          TO_CHAR(COALESCE(approved_at, created_at), 'YYYY-MM') AS month,
          COALESCE(SUM(amount), 0)::numeric(12,2) AS maintenance_revenue
        FROM maintenance_payments
        WHERE status = 'APPROVED'
          AND COALESCE(approved_at, created_at) >= (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months')
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      query(`
        SELECT
          COALESCE(pp.name, 'Unassigned') AS plan_name,
          COUNT(ol.id)::int AS count
        FROM owner_licenses ol
        LEFT JOIN pricing_plans pp ON pp.id = ol.plan_id
        GROUP BY 1
        ORDER BY count DESC
      `),
    ]);

  return {
    owners: ownersRes.rows,
    total_maintenance_revenue: Number(maintRevRes.rows[0]?.total_maintenance_revenue || 0),
    pending_payments_count: pendingRevRes.rows[0]?.pending_payments_count || 0,
    pending_inquiries_count: pendingInqRes.rows[0]?.pending_inquiries_count || 0,
    platform_buildings: footprintRes.rows[0]?.platform_buildings || 0,
    platform_units: footprintRes.rows[0]?.platform_units || 0,
    platform_tenants: footprintRes.rows[0]?.platform_tenants || 0,
    monthly_revenue: monthlyRes.rows.map((r) => ({
      month: r.month,
      maintenance_revenue: Number(r.maintenance_revenue || 0),
    })),
    plan_breakdown: planBreakRes.rows,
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
      ol.plan_id,
      pp.name AS plan_name,
      pp.slug AS plan_slug,
      ol.workspace_name,
      ol.workspace_slug,
      ol.join_code,
      ol.logo_url,
      ol.billing_cycle,
      ol.setup_fee_paid,
      ol.maintenance_fee,
      ol.max_units,
      ol.max_buildings,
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
      ), 0) AS unit_count,
      COALESCE((
        SELECT COUNT(*)::int
        FROM tenants t
        WHERE t.owner_id = u.id AND t.status = 'ACTIVE'
      ), 0) AS tenant_count,
      COALESCE((
        SELECT COUNT(*)::int
        FROM users s
        WHERE s.owner_id = u.id AND s.role = 'MANAGER' AND s.is_active = TRUE
      ), 0) AS staff_count
    FROM users u
    LEFT JOIN owner_licenses ol ON ol.owner_id = u.id
    LEFT JOIN pricing_plans pp ON pp.id = ol.plan_id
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
  workspace_slug,
  plan_id,
  inquiry_id,
  billing_cycle,
  setup_fee_paid,
  maintenance_fee,
  max_units,
  max_buildings,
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

    const resolvedSlug =
      workspace_slug ||
      (await generateUniqueWorkspaceSlug(
        (sql, params) => client.query(sql, params),
        workspace_name || name
      ));

    const licRes = await client.query(
      `INSERT INTO owner_licenses (
         owner_id, plan_id, workspace_name, workspace_slug, join_code, billing_cycle, setup_fee_paid,
         maintenance_fee, max_units, max_buildings, status, expires_at, grace_days, notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE', $11, $12, $13)
       RETURNING *`,
      [
        owner.id,
        plan_id || null,
        workspace_name || `${name}'s Workspace`,
        resolvedSlug,
        joinCode,
        billing_cycle,
        setup_fee_paid,
        maintenance_fee,
        max_units,
        max_buildings ?? null,
        expires_at,
        grace_days,
        notes || null,
      ]
    );

    if (inquiry_id) {
      await client.query(
        `UPDATE setup_inquiries SET status = 'CONVERTED', updated_at = NOW() WHERE id = $1`,
        [inquiry_id]
      );
    }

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

async function updateOwnerLicense(ownerId, fields, adminId = null) {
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
    'plan_id',
    'workspace_name',
    'billing_cycle',
    'setup_fee_paid',
    'maintenance_fee',
    'max_units',
    'max_buildings',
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

  let updatedRow;
  if (updates.length === 0) {
    const res = await query(`SELECT * FROM owner_licenses WHERE owner_id = $1`, [ownerId]);
    updatedRow = res.rows[0];
  } else {
    updates.push('updated_at = NOW()');
    values.push(ownerId);
    const res = await query(
      `UPDATE owner_licenses SET ${updates.join(', ')} WHERE owner_id = $${idx} RETURNING *`,
      values
    );
    updatedRow = res.rows[0];
  }

  if (fields.record_payment && Number(fields.record_payment.amount) > 0) {
    const rp = fields.record_payment;
    await query(
      `INSERT INTO maintenance_payments (
         owner_id, billing_cycle, amount, payment_method, trx_id,
         status, admin_note, approved_by, approved_at
       ) VALUES ($1, $2, $3, $4, $5, 'APPROVED', $6, $7, NOW())`,
      [
        ownerId,
        rp.billing_cycle || 'YEARLY',
        Number(rp.amount),
        rp.payment_method || 'CASH',
        rp.trx_id,
        rp.admin_note || 'Recorded directly by Super Admin',
        adminId,
      ]
    );
  }

  return updatedRow;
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
      const intervalStr = payment.billing_cycle === 'HALF_YEARLY' ? '6 months' : '1 year';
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

async function listPlans() {
  const res = await query(
    `SELECT pp.*,
       COALESCE((SELECT COUNT(*)::int FROM owner_licenses ol WHERE ol.plan_id = pp.id), 0) AS client_count
     FROM pricing_plans pp
     ORDER BY pp.sort_order ASC, pp.id ASC`
  );
  return res.rows.map((r) => ({
    ...r,
    setup_fee: Number(r.setup_fee || 0),
    half_yearly_fee: Number(r.half_yearly_fee || 0),
    yearly_fee: Number(r.yearly_fee || 0),
    features: Array.isArray(r.features) ? r.features : [],
  }));
}

async function updatePlan(planId, fields) {
  const existing = await query(`SELECT * FROM pricing_plans WHERE id = $1`, [planId]);
  if (existing.rows.length === 0) return null;

  const allowed = [
    'name',
    'tagline',
    'badge_text',
    'max_units',
    'max_buildings',
    'setup_fee',
    'half_yearly_fee',
    'yearly_fee',
    'is_custom',
    'is_popular',
    'is_active',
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

  if (fields.features !== undefined) {
    updates.push(`features = $${idx++}::jsonb`);
    values.push(JSON.stringify(fields.features));
  }

  if (fields.is_popular === true) {
    await query(`UPDATE pricing_plans SET is_popular = FALSE WHERE id != $1`, [planId]);
  }

  if (updates.length === 0) return existing.rows[0];

  updates.push(`updated_at = NOW()`);
  values.push(planId);

  const res = await query(
    `UPDATE pricing_plans SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  const row = res.rows[0];
  return {
    ...row,
    setup_fee: Number(row.setup_fee || 0),
    half_yearly_fee: Number(row.half_yearly_fee || 0),
    yearly_fee: Number(row.yearly_fee || 0),
    features: Array.isArray(row.features) ? row.features : [],
  };
}

async function listSetupInquiries(statusFilter = null) {
  const params = [];
  let whereSql = '';
  if (statusFilter && statusFilter !== 'ALL') {
    params.push(statusFilter);
    whereSql = `WHERE status = $1`;
  }
  const res = await query(
    `SELECT *
     FROM setup_inquiries
     ${whereSql}
     ORDER BY CASE WHEN status = 'PENDING' THEN 0 WHEN status = 'CONTACTED' THEN 1 ELSE 2 END, created_at DESC`,
    params
  );
  return res.rows;
}

async function updateSetupInquiry(inquiryId, fields) {
  const existing = await query(`SELECT * FROM setup_inquiries WHERE id = $1`, [inquiryId]);
  if (existing.rows.length === 0) return null;

  const updates = [];
  const values = [];
  let idx = 1;
  if (fields.status !== undefined) {
    updates.push(`status = $${idx++}`);
    values.push(fields.status);
  }
  if (fields.notes !== undefined) {
    updates.push(`notes = $${idx++}`);
    values.push(fields.notes);
  }
  if (updates.length === 0) return existing.rows[0];

  updates.push(`updated_at = NOW()`);
  values.push(inquiryId);

  const res = await query(
    `UPDATE setup_inquiries SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return res.rows[0];
}

module.exports = {
  getOverviewStats,
  listOwnersWithLicenses,
  createOwnerAndLicense,
  updateOwnerLicense,
  listMaintenancePayments,
  reviewMaintenancePayment,
  listPlans,
  updatePlan,
  listSetupInquiries,
  updateSetupInquiry,
};
