const { query, getClient } = require('../../config/db');

async function getAllPermissions() {
  const res = await query(`SELECT id, code, description FROM permissions WHERE code != 'staff.manage' ORDER BY code ASC`);
  return res.rows;
}

async function listStaffByOwner(ownerId) {
  const sql = `
    SELECT 
      u.id, 
      u.auth_user_id, 
      u.owner_id, 
      u.name, 
      u.email, 
      u.phone, 
      u.role, 
      u.is_active, 
      u.created_at,
      COALESCE(
        json_agg(
          json_build_object('id', p.id, 'code', p.code, 'description', p.description)
        ) FILTER (WHERE p.id IS NOT NULL),
        '[]'
      ) as permissions,
      COALESCE(
        array_agg(p.code) FILTER (WHERE p.code IS NOT NULL),
        '{}'
      ) as permission_codes
    FROM users u
    LEFT JOIN user_permissions up ON up.user_id = u.id
    LEFT JOIN permissions p ON p.id = up.permission_id
    WHERE u.owner_id = $1 AND u.role = 'MANAGER'
    GROUP BY u.id
    ORDER BY u.created_at DESC;
  `;
  const res = await query(sql, [ownerId]);
  return res.rows;
}

async function findStaffById(staffId, ownerId) {
  const sql = `
    SELECT 
      u.id, 
      u.auth_user_id, 
      u.owner_id, 
      u.name, 
      u.email, 
      u.phone, 
      u.role, 
      u.is_active, 
      u.created_at,
      COALESCE(
        array_agg(p.code) FILTER (WHERE p.code IS NOT NULL),
        '{}'
      ) as permission_codes
    FROM users u
    LEFT JOIN user_permissions up ON up.user_id = u.id
    LEFT JOIN permissions p ON p.id = up.permission_id
    WHERE u.id = $1 AND u.owner_id = $2 AND u.role = 'MANAGER'
    GROUP BY u.id;
  `;
  const res = await query(sql, [staffId, ownerId]);
  return res.rows[0];
}

async function createStaffUser({ auth_user_id, owner_id, name, email, phone }) {
  const res = await query(
    `INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active)
     VALUES ($1, $2, $3, $4, $5, 'MANAGER', TRUE)
     RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active, created_at`,
    [auth_user_id, owner_id, name, email, phone]
  );
  return res.rows[0];
}

async function syncStaffPermissions(userId, permissionCodes) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // Remove existing permissions
    await client.query(`DELETE FROM user_permissions WHERE user_id = $1`, [userId]);

    if (permissionCodes && permissionCodes.length > 0) {
      // Find IDs for codes
      const permRes = await client.query(
        `SELECT id, code FROM permissions WHERE code = ANY($1)`,
        [permissionCodes]
      );

      for (const row of permRes.rows) {
        await client.query(
          `INSERT INTO user_permissions (user_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, row.id]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateStaffProfile(staffId, ownerId, { name, phone }) {
  const updates = [];
  const values = [];
  let paramIdx = 1;

  if (name !== undefined) {
    updates.push(`name = $${paramIdx++}`);
    values.push(name);
  }
  if (phone !== undefined) {
    updates.push(`phone = $${paramIdx++}`);
    values.push(phone);
  }

  if (updates.length === 0) return findStaffById(staffId, ownerId);

  updates.push(`updated_at = NOW()`);
  values.push(staffId, ownerId);

  const sql = `
    UPDATE users
    SET ${updates.join(', ')}
    WHERE id = $${paramIdx++} AND owner_id = $${paramIdx++} AND role = 'MANAGER'
    RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active, updated_at;
  `;

  const res = await query(sql, values);
  return res.rows[0];
}

async function updateStaffStatus(staffId, ownerId, isActive) {
  const sql = `
    UPDATE users
    SET is_active = $1, updated_at = NOW()
    WHERE id = $2 AND owner_id = $3 AND role = 'MANAGER'
    RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active;
  `;
  const res = await query(sql, [isActive, staffId, ownerId]);
  return res.rows[0];
}

async function deleteStaff(staffId, ownerId) {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM user_permissions WHERE user_id = $1', [staffId]);
    const res = await client.query(
      'DELETE FROM users WHERE id = $1 AND owner_id = $2 AND role = $3 RETURNING *',
      [staffId, ownerId, 'MANAGER']
    );
    await client.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getAllPermissions,
  listStaffByOwner,
  findStaffById,
  createStaffUser,
  syncStaffPermissions,
  updateStaffProfile,
  updateStaffStatus,
  deleteStaff,
};
