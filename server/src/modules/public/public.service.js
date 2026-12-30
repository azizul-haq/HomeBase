const { query } = require('../../config/db');
const { formatEntityId } = require('../../utils/entityId');
const { AppError } = require('../../middleware/error');

async function getActivePlans() {
  const res = await query(
    `SELECT id, slug, name, tagline, badge_text, max_units, max_buildings,
            setup_fee, half_yearly_fee, yearly_fee, is_custom, features,
            is_popular, sort_order, updated_at
     FROM pricing_plans
     WHERE is_active = TRUE
     ORDER BY sort_order ASC, id ASC`
  );
  return res.rows.map((r) => ({
    ...r,
    setup_fee: Number(r.setup_fee || 0),
    half_yearly_fee: Number(r.half_yearly_fee || 0),
    yearly_fee: Number(r.yearly_fee || 0),
    features: Array.isArray(r.features) ? r.features : [],
  }));
}

async function createSetupInquiry(data) {
  const res = await query(
    `INSERT INTO setup_inquiries (
       full_name, phone, email, building_name, city, estimated_units,
       plan_slug, billing_cycle, notes, status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING')
     RETURNING id, status, plan_slug, billing_cycle, created_at`,
    [
      data.full_name,
      data.phone,
      data.email || null,
      data.building_name || null,
      data.city || null,
      data.estimated_units || null,
      data.plan_slug || 'growth',
      data.billing_cycle || 'YEARLY',
      data.notes || null,
    ]
  );
  const row = res.rows[0];
  return {
    id: row.id,
    inquiry_code: `INQ-${String(row.id).padStart(4, '0')}`,
    status: row.status,
    plan_slug: row.plan_slug,
    billing_cycle: row.billing_cycle,
    created_at: row.created_at,
    _ref: formatEntityId('inquiry', row.id),
  };
}

async function getWorkspaceByCode(rawCode) {
  const identifier = String(rawCode || '').trim();
  if (!identifier || identifier.length < 2 || identifier.length > 64) {
    throw new AppError('Workspace not found.', 404);
  }
  const res = await query(
    `SELECT workspace_name, workspace_slug, join_code, logo_url
     FROM owner_licenses
     WHERE (LOWER(workspace_slug) = LOWER($1) OR UPPER(join_code) = UPPER($1))
       AND status != 'SUSPENDED'
     LIMIT 1`,
    [identifier]
  );
  if (res.rows.length === 0) {
    throw new AppError('Workspace not found.', 404);
  }
  return res.rows[0];
}

module.exports = {
  getActivePlans,
  createSetupInquiry,
  getWorkspaceByCode,
};
