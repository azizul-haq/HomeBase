const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

async function listTenants(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      t.id, 
      t.owner_id, 
      t.user_id, 
      t.full_name, 
      t.phone, 
      t.email, 
      t.father_name, 
      t.occupation, 
      t.permanent_address, 
      t.nid_number, 
      t.nid_image_url, 
      t.photo_url, 
      t.nid_verified, 
      t.nid_verified_at, 
      t.status, 
      t.created_at, 
      t.updated_at,
      t.applied_building_id,
      t.applied_unit_id,
      t.applied_at,
      t.rejection_reason,
      t.emergency_contact_name,
      t.emergency_contact_phone,
      t.emergency_contact_relation,
      u_ver.name as verified_by_name,
      COALESCE(b.id, app_b.id) as building_id,
      COALESCE(b.name, app_b.name) as building_name,
      COALESCE(un.id, app_un.id) as unit_id,
      COALESCE(un.unit_no, app_un.unit_no) as unit_no,
      a.id as active_agreement_id,
      a.monthly_rent,
      COUNT(DISTINCT tfm.id) as family_count,
      ti.token as invite_token,
      ti.status as invite_status,
      ti.expires_at as invite_expires_at
  `;

  const fromClause = `
    FROM tenants t
    LEFT JOIN users u_ver ON u_ver.id = t.nid_verified_by
    LEFT JOIN LATERAL (
      SELECT id, unit_id, monthly_rent
      FROM agreements
      WHERE tenant_id = t.id AND status = 'ACTIVE'
      ORDER BY id DESC
      LIMIT 1
    ) a ON true
    LEFT JOIN units un ON un.id = a.unit_id
    LEFT JOIN buildings b ON b.id = un.building_id
    LEFT JOIN buildings app_b ON app_b.id = t.applied_building_id
    LEFT JOIN units app_un ON app_un.id = t.applied_unit_id
    LEFT JOIN tenant_family_members tfm ON tfm.tenant_id = t.id
    LEFT JOIN LATERAL (
      SELECT token, status, expires_at 
      FROM tenant_invitations 
      WHERE tenant_id = t.id 
      ORDER BY created_at DESC 
      LIMIT 1
    ) ti ON true
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['t.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['t.full_name', 't.phone', 't.nid_number', 't.email'],
    idSearch: [{ column: 't.id', prefix: 'TEN' }],
    filterMappings: {
      status: 't.status',
      nid_verified: 't.nid_verified',
      building_id: 'COALESCE(b.id, app_b.id)',
    },
    sortWhitelist: ['full_name', 'created_at', 'status', 'nid_verified'],
    defaultSort: 'lower(t.full_name)',
    defaultOrder: 'asc',
    countColumn: 't.id',
  });

  // Append GROUP BY before ORDER BY
  const orderByIndex = sql.lastIndexOf('ORDER BY');
  const groupedSql = `${sql.slice(0, orderByIndex)} GROUP BY t.id, u_ver.name, b.id, b.name, app_b.id, app_b.name, un.id, un.unit_no, app_un.id, app_un.unit_no, a.id, a.monthly_rent, ti.token, ti.status, ti.expires_at ${sql.slice(orderByIndex)}`;

  const [dataResult, countResult] = await Promise.all([
    query(groupedSql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countResult.rows[0]?.total || 0, page, limit);

  return {
    data: dataResult.rows,
    meta,
  };
}

async function findTenantById(id, ownerId) {
  const tenantSql = `
    SELECT 
      t.*,
      u_ver.name as verified_by_name,
      u_portal.email as portal_email,
      u_owner.name as owner_name,
      u_owner.phone as owner_phone,
      COALESCE(b.id, app_b.id) as building_id,
      COALESCE(b.name, app_b.name) as building_name,
      COALESCE(b.address, app_b.address) as building_address,
      COALESCE(un.id, app_un.id) as unit_id,
      COALESCE(un.unit_no, app_un.unit_no) as unit_no,
      a.id as active_agreement_id,
      a.start_date as lease_start,
      a.end_date as lease_end,
      a.monthly_rent,
      ti.token as invite_token,
      ti.status as invite_status,
      ti.expires_at as invite_expires_at
    FROM tenants t
    LEFT JOIN users u_ver ON u_ver.id = t.nid_verified_by
    LEFT JOIN users u_portal ON u_portal.id = t.user_id
    LEFT JOIN users u_owner ON u_owner.id = t.owner_id
    LEFT JOIN agreements a ON a.tenant_id = t.id AND a.status = 'ACTIVE'
    LEFT JOIN units un ON un.id = a.unit_id
    LEFT JOIN buildings b ON b.id = un.building_id
    LEFT JOIN buildings app_b ON app_b.id = t.applied_building_id
    LEFT JOIN units app_un ON app_un.id = t.applied_unit_id
    LEFT JOIN LATERAL (
      SELECT token, status, expires_at 
      FROM tenant_invitations 
      WHERE tenant_id = t.id 
      ORDER BY created_at DESC 
      LIMIT 1
    ) ti ON true
    WHERE t.id = $1 AND t.owner_id = $2;
  `;
  const tenantRes = await query(tenantSql, [id, ownerId]);
  if (!tenantRes.rows[0]) return null;

  const tenant = tenantRes.rows[0];

  // Fetch family members & past lease history
  const [familyRes, pastAgRes] = await Promise.all([
    query(
      `SELECT * FROM tenant_family_members WHERE tenant_id = $1 ORDER BY id ASC`,
      [id]
    ),
    query(
      `SELECT
         a.id, a.unit_id, a.start_date, a.end_date, a.monthly_rent,
         a.status, a.terminated_at, a.termination_reason,
         u.unit_no, b.name AS building_name
       FROM agreements a
       JOIN units u ON u.id = a.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE a.tenant_id = $1 AND a.owner_id = $2 AND a.status != 'ACTIVE'
       ORDER BY a.start_date DESC`,
      [id, ownerId]
    ),
  ]);
  tenant.family_members = familyRes.rows;
  tenant.past_agreements = pastAgRes.rows;

  return tenant;
}

async function findTenantByNID(nidNumber, ownerId) {
  if (!nidNumber) return null;
  const res = await query(
    `SELECT * FROM tenants WHERE nid_number = $1 AND owner_id = $2`,
    [nidNumber, ownerId]
  );
  return res.rows[0];
}

async function createTenantWithFamily({
  owner_id,
  full_name,
  phone,
  email,
  father_name,
  occupation,
  permanent_address,
  nid_number,
  emergency_contact_name,
  emergency_contact_phone,
  emergency_contact_relation,
  family_members = [],
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const tenantSql = `
      INSERT INTO tenants (
        owner_id, full_name, phone, email, father_name, occupation,
        permanent_address, nid_number,
        emergency_contact_name, emergency_contact_phone, emergency_contact_relation,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'ACTIVE')
      RETURNING *;
    `;
    const tenantRes = await client.query(tenantSql, [
      owner_id,
      full_name,
      phone,
      email || null,
      father_name || null,
      occupation || null,
      permanent_address || null,
      nid_number || null,
      emergency_contact_name || null,
      emergency_contact_phone || null,
      emergency_contact_relation || null,
    ]);

    const tenant = tenantRes.rows[0];

    // Insert family members if provided
    tenant.family_members = [];
    if (family_members && family_members.length > 0) {
      for (const m of family_members) {
        const famRes = await client.query(
          `INSERT INTO tenant_family_members (tenant_id, name, relation, age, phone, nid_number)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *;`,
          [tenant.id, m.name, m.relation || 'Family Member', m.age || null, m.phone || null, m.nid_number || null]
        );
        tenant.family_members.push(famRes.rows[0]);
      }
    }

    await client.query('COMMIT');
    return tenant;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const ALLOWED_TENANT_FIELDS = [
  'full_name', 'email', 'phone', 'father_name', 'nid_number', 'nid_image_url', 'photo_url',
  'emergency_contact_name', 'emergency_contact_relation', 'emergency_contact_phone',
  'permanent_address', 'occupation', 'status',
];

async function updateTenant(id, ownerId, fields) {
  const updates = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined && key !== 'family_members' && ALLOWED_TENANT_FIELDS.includes(key)) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  if (updates.length === 0) return findTenantById(id, ownerId);

  updates.push(`updated_at = NOW()`);
  values.push(id, ownerId);

  const sql = `
    UPDATE tenants
    SET ${updates.join(', ')}
    WHERE id = $${idx++} AND owner_id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function setNidVerification(id, ownerId, isVerified, verifiedByUserId) {
  const sql = `
    UPDATE tenants
    SET 
      nid_verified = $1,
      nid_verified_by = $2,
      nid_verified_at = $3,
      updated_at = NOW()
    WHERE id = $4 AND owner_id = $5
    RETURNING *;
  `;
  const res = await query(sql, [
    isVerified,
    isVerified ? verifiedByUserId : null,
    isVerified ? new Date() : null,
    id,
    ownerId,
  ]);
  return res.rows[0];
}

async function updateDocumentUrls(id, ownerId, { photo_url, nid_image_url }) {
  const updates = [];
  const values = [];
  let idx = 1;

  if (photo_url) {
    updates.push(`photo_url = $${idx++}`);
    values.push(photo_url);
  }
  if (nid_image_url) {
    updates.push(`nid_image_url = $${idx++}`);
    values.push(nid_image_url);
  }

  if (updates.length === 0) return findTenantById(id, ownerId);

  updates.push(`updated_at = NOW()`);
  values.push(id, ownerId);

  const sql = `
    UPDATE tenants
    SET ${updates.join(', ')}
    WHERE id = $${idx++} AND owner_id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function countAgreementsForTenant(tenantId) {
  const res = await query(`SELECT COUNT(*) as count FROM agreements WHERE tenant_id = $1`, [tenantId]);
  return parseInt(res.rows[0]?.count || 0, 10);
}

async function markTenantFormer(id, ownerId) {
  const res = await query(
    `UPDATE tenants SET status = 'FORMER', updated_at = NOW() WHERE id = $1 AND owner_id = $2 RETURNING *`,
    [id, ownerId]
  );
  return res.rows[0];
}

async function deleteTenantHard(id, ownerId) {
  const res = await query(
    `DELETE FROM tenants WHERE id = $1 AND owner_id = $2 RETURNING id`,
    [id, ownerId]
  );
  return res.rows[0];
}

async function addFamilyMember(tenantId, data) {
  const sql = `
    INSERT INTO tenant_family_members (tenant_id, name, relation, age, phone, nid_number)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;
  const res = await query(sql, [
    tenantId,
    data.name,
    data.relation || 'Family Member',
    data.age || null,
    data.phone || null,
    data.nid_number || null,
  ]);
  return res.rows[0];
}

async function removeFamilyMember(familyId, tenantId) {
  const res = await query(
    `DELETE FROM tenant_family_members WHERE id = $1 AND tenant_id = $2 RETURNING *`,
    [familyId, tenantId]
  );
  return res.rows[0] || null;
}

async function createOrUpdateInvitation({ tenant_id, owner_id, email, token, expires_at }) {
  await query(
    `UPDATE tenant_invitations SET status = 'EXPIRED' WHERE tenant_id = $1 AND status = 'PENDING'`,
    [tenant_id]
  );

  const res = await query(
    `INSERT INTO tenant_invitations (tenant_id, owner_id, email, token, status, expires_at)
     VALUES ($1, $2, $3, $4, 'PENDING', $5)
     RETURNING *`,
    [tenant_id, owner_id, email, token, expires_at]
  );
  return res.rows[0];
}

async function findInvitationByToken(token) {
  const sql = `
    SELECT 
      ti.*,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      t.permanent_address,
      t.nid_number,
      t.father_name,
      t.occupation,
      t.user_id as tenant_user_id,
      u.name as owner_name,
      b.name as building_name,
      b.address as building_address,
      un.unit_no,
      a.monthly_rent,
      a.security_deposit
    FROM tenant_invitations ti
    JOIN tenants t ON t.id = ti.tenant_id
    JOIN users u ON u.id = ti.owner_id
    LEFT JOIN agreements a ON a.tenant_id = t.id AND a.status = 'ACTIVE'
    LEFT JOIN units un ON un.id = a.unit_id
    LEFT JOIN buildings b ON b.id = un.building_id
    WHERE ti.token = $1;
  `;
  const res = await query(sql, [token]);
  return res.rows[0] || null;
}

async function acceptInvitation({ invitationId, userId, tenantId, name, phone, permanentAddress }) {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE tenant_invitations SET status = 'ACCEPTED', accepted_at = NOW() WHERE id = $1`,
      [invitationId]
    );

    await client.query(
      `UPDATE tenants 
       SET user_id = $1, full_name = COALESCE($2, full_name), phone = COALESCE($3, phone), permanent_address = COALESCE($4, permanent_address), updated_at = NOW() 
       WHERE id = $5`,
      [userId, name, phone, permanentAddress, tenantId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function approveTenant(id, ownerId, approvedByUserId) {
  const sql = `
    UPDATE tenants
    SET status = 'ACTIVE',
        nid_verified = TRUE,
        nid_verified_by = $1,
        nid_verified_at = NOW(),
        rejection_reason = NULL,
        updated_at = NOW()
    WHERE id = $2 AND owner_id = $3
    RETURNING *;
  `;
  const res = await query(sql, [approvedByUserId, id, ownerId]);
  return res.rows[0];
}

async function rejectTenant(id, ownerId, rejectionReason) {
  const sql = `
    UPDATE tenants
    SET status = 'REJECTED',
        nid_verified = FALSE,
        rejection_reason = $1,
        updated_at = NOW()
    WHERE id = $2 AND owner_id = $3
    RETURNING *;
  `;
  const res = await query(sql, [rejectionReason || 'Application details could not be verified.', id, ownerId]);
  return res.rows[0];
}

module.exports = {
  listTenants,
  findTenantById,
  findTenantByNID,
  createTenantWithFamily,
  updateTenant,
  setNidVerification,
  approveTenant,
  rejectTenant,
  updateDocumentUrls,
  countAgreementsForTenant,
  markTenantFormer,
  deleteTenantHard,
  addFamilyMember,
  removeFamilyMember,
  createOrUpdateInvitation,
  findInvitationByToken,
  acceptInvitation,
};
