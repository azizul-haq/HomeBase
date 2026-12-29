const { query } = require('../../config/db');

async function findUserByEmail(email) {
  const res = await query(
    `SELECT u.id, u.auth_user_id, u.owner_id, u.name, u.email, u.phone, u.role, u.is_active, u.photo_url, u.created_at
     FROM users u
     WHERE lower(u.email) = lower($1)`,
    [email]
  );
  return res.rows[0];
}

async function findUserById(id) {
  const res = await query(
    `SELECT u.id, u.auth_user_id, u.owner_id, u.name, u.email, u.phone, u.role, u.is_active, u.photo_url, u.created_at
     FROM users u
     WHERE u.id = $1`,
    [id]
  );
  return res.rows[0];
}

async function findUserByAuthId(authUserId) {
  const res = await query(
    `SELECT u.id, u.auth_user_id, u.owner_id, u.name, u.email, u.phone, u.role, u.is_active, u.photo_url, u.created_at
     FROM users u
     WHERE u.auth_user_id = $1`,
    [authUserId]
  );
  return res.rows[0];
}

async function createUser({ auth_user_id, name, email, phone, role = 'OWNER', owner_id = null }) {
  const res = await query(
    `INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, TRUE)
     RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active, created_at`,
    [auth_user_id, owner_id, name, email, phone, role]
  );
  return res.rows[0];
}

async function linkAuthUser(userId, authUserId) {
  const res = await query(
    `UPDATE users
     SET auth_user_id = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active`,
    [authUserId, userId]
  );
  return res.rows[0];
}

async function getUserPermissions(userId) {
  const res = await query(
    `SELECT p.code
     FROM user_permissions up
     JOIN permissions p ON p.id = up.permission_id
     WHERE up.user_id = $1`,
    [userId]
  );
  return res.rows.map((r) => r.code);
}

const ALLOWED_USER_FIELDS = ['name', 'phone', 'photo_url', 'is_active', 'role', 'auth_user_id', 'owner_id'];

async function updateUser(userId, fields) {
  const updates = [];
  const values = [];
  let idx = 1;
  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined && ALLOWED_USER_FIELDS.includes(key)) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }
  if (updates.length === 0) return findUserById(userId);
  updates.push('updated_at = NOW()');
  values.push(userId);
  const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`;
  const res = await query(sql, values);
  return res.rows[0];
}

module.exports = {
  findUserByEmail,
  findUserById,
  findUserByAuthId,
  createUser,
  linkAuthUser,
  updateUser,
  getUserPermissions,
};
