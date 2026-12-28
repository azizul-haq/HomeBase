const { AppError } = require('./error');

/**
 * RBAC Middleware:
 * Authorizes request based on required role or granular manager permission code.
 *
 * Rules:
 * 1. OWNER always bypasses and has full CRUD access to all modules in their workspace.
 * 2. MANAGER is checked against req.user.permissions array for the required permissionCode.
 * 3. TENANT is allowed only if explicitly specified in allowedRoles.
 *
 * @param {string|string[]} requiredPermissions - Required permission code(s) (e.g. 'building.manage')
 * @param {string[]} allowedRoles - List of roles permitted (default: ['OWNER', 'MANAGER'])
 */
function rbac(requiredPermissions = [], allowedRoles = ['OWNER', 'MANAGER']) {
  const permList = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];

  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Unauthorized: User not authenticated', 401));
    }

    const { role, permissions } = req.user;

    // Check if role is allowed
    if (!allowedRoles.includes(role)) {
      return next(new AppError(`Forbidden: Access denied for role ${role}`, 403));
    }

    // OWNER has full access
    if (role === 'OWNER' || role === 'SUPER_ADMIN') {
      return next();
    }

    // MANAGER requires specific permission if defined
    if (role === 'MANAGER') {
      if (permList.length === 0) {
        return next();
      }

      const hasPermission = permList.some((perm) => permissions.includes(perm));
      if (!hasPermission) {
        return next(
          new AppError(
            `Forbidden: You lack the required permission (${permList.join(', ')})`,
            403
          )
        );
      }
      return next();
    }

    // TENANT role
    if (role === 'TENANT') {
      return next();
    }

    return next(new AppError('Forbidden: Access denied', 403));
  };
}

function authorize(...allowedRoles) {
  return rbac([], allowedRoles.flat());
}

module.exports = {
  rbac,
  authorize,
};

