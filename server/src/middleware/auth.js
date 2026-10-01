const { supabaseAdmin } = require('../config/supabase');
const { query } = require('../config/db');
const { AppError } = require('./error');

/**
 * Authentication Middleware:
 * Validates Supabase JWT Bearer token and attaches authenticated user & workspace context.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required: missing or invalid authorization header', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Authentication token missing', 401);
    }

    // Verify token with Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !authData.user) {
      throw new AppError('Invalid or expired authentication session', 401);
    }

    const authUser = authData.user;

    // Fetch matching user from application public.users table
    let userResult = await query(
      `SELECT u.id, u.auth_user_id, u.owner_id, u.name, u.email, u.phone, u.role, u.is_active
       FROM users u
       WHERE u.auth_user_id = $1 OR (u.email = $2 AND u.auth_user_id IS NULL)`,
      [authUser.id, authUser.email]
    );

    let dbUser = userResult.rows[0];

    // If user exists by email but auth_user_id was not yet linked, link it now
    if (dbUser && !dbUser.auth_user_id) {
      await query(`UPDATE users SET auth_user_id = $1 WHERE id = $2`, [authUser.id, dbUser.id]);
      dbUser.auth_user_id = authUser.id;
    }

    // If user signed up via Supabase Auth but public.users row not yet created, auto-create as OWNER
    if (!dbUser) {
      const name = authUser.user_metadata?.full_name || authUser.email.split('@')[0];
      const phone = authUser.user_metadata?.phone || null;
      const insertResult = await query(
        `INSERT INTO users (auth_user_id, name, email, phone, role, is_active)
         VALUES ($1, $2, $3, $4, 'OWNER', TRUE)
         RETURNING id, auth_user_id, owner_id, name, email, phone, role, is_active`,
        [authUser.id, name, authUser.email, phone]
      );
      dbUser = insertResult.rows[0];
    }

    if (!dbUser.is_active) {
      throw new AppError('Your account has been deactivated. Please contact support.', 403);
    }

    // Fetch user permissions if MANAGER
    let permissions = [];
    if (dbUser.role === 'MANAGER') {
      const permResult = await query(
        `SELECT p.code
         FROM user_permissions up
         JOIN permissions p ON p.id = up.permission_id
         WHERE up.user_id = $1`,
        [dbUser.id]
      );
      permissions = permResult.rows.map((row) => row.code);
    }

    // Attach user context to request
    req.user = {
      id: dbUser.id,
      auth_user_id: dbUser.auth_user_id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      // Workspace root isolation: Owner's own ID is workspace root; for staff/tenants it's owner_id
      owner_id: dbUser.role === 'OWNER' ? dbUser.id : dbUser.owner_id,
      permissions,
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authenticate,
};
