const { supabaseAdmin } = require('../config/supabase');
const { query } = require('../config/db');
const { AppError } = require('./error');
const { licenseGuard } = require('./licenseGuard');

const tokenCache = new Map();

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

    // Verify token with Supabase Auth (cached for 60 seconds to eliminate remote network latency)
    const now = Date.now();
    let authUser = null;
    const cached = tokenCache.get(token);
    if (cached && cached.expiresAt > now) {
      authUser = cached.user;
    } else {
      const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
      if (authError || !authData.user) {
        tokenCache.delete(token);
        throw new AppError('Invalid or expired authentication session', 401);
      }
      authUser = authData.user;
      tokenCache.set(token, { user: authUser, expiresAt: now + 60 * 1000 });

      // Periodically purge expired cache entries
      if (tokenCache.size > 1000) {
        for (const [k, v] of tokenCache.entries()) {
          if (v.expiresAt <= now) tokenCache.delete(k);
        }
      }
    }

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

    // Reject unprovisioned users to prevent unauthorized privilege escalation to OWNER
    if (!dbUser) {
      throw new AppError('User profile not found. Please complete registration or contact your workspace administrator.', 401);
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
      owner_id: dbUser.role === 'OWNER' ? dbUser.id : dbUser.role === 'SUPER_ADMIN' ? null : dbUser.owner_id,
      permissions,
    };

    return licenseGuard(req, res, next);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authenticate,
};
