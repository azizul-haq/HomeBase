const WORKSPACE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const RESERVED_SLUGS = new Set([
  'admin',
  'super-admin',
  'login',
  'register',
  'signup',
  'api',
  'w',
  'features',
  'pricing',
  'about',
  'contact',
  'dashboard',
  'owner',
  'manager',
  'tenant',
  'maintenance',
  'public',
  'static',
  'images',
  'assets',
  'homebase',
]);

function slugifyWorkspaceName(input) {
  const raw = String(input || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  return raw || 'building';
}

function isValidWorkspaceSlug(slug) {
  const s = String(slug || '').trim().toLowerCase();
  return s.length >= 2 && s.length <= 64 && WORKSPACE_SLUG_REGEX.test(s);
}

function isReservedWorkspaceSlug(slug) {
  return RESERVED_SLUGS.has(String(slug || '').trim().toLowerCase());
}

/**
 * Generates a unique, URL-safe workspace_slug against owner_licenses.
 * Accepts any queryFn with signature (sql, params) => Promise<{ rows }>.
 */
async function generateUniqueWorkspaceSlug(queryFn, desiredNameOrSlug, excludeOwnerId = null) {
  let base = slugifyWorkspaceName(desiredNameOrSlug);
  if (RESERVED_SLUGS.has(base)) {
    base = `${base}-building`.slice(0, 48).replace(/-+$/g, '');
  }

  const isTaken = async (candidate) => {
    if (excludeOwnerId !== null && excludeOwnerId !== undefined) {
      const res = await queryFn(
        `SELECT 1 FROM owner_licenses WHERE LOWER(workspace_slug) = LOWER($1) AND owner_id != $2 LIMIT 1`,
        [candidate, excludeOwnerId]
      );
      return res.rows.length > 0;
    }
    const res = await queryFn(
      `SELECT 1 FROM owner_licenses WHERE LOWER(workspace_slug) = LOWER($1) LIMIT 1`,
      [candidate]
    );
    return res.rows.length > 0;
  };

  if (!(await isTaken(base))) {
    return base;
  }

  for (let i = 2; i <= 500; i++) {
    const suffix = `-${i}`;
    const trimmedBase = base.slice(0, 48 - suffix.length).replace(/-+$/g, '');
    const candidate = `${trimmedBase}${suffix}`;
    if (!(await isTaken(candidate))) {
      return candidate;
    }
  }

  return `${base.slice(0, 38)}-${Date.now().toString(36)}`;
}

module.exports = {
  WORKSPACE_SLUG_REGEX,
  RESERVED_SLUGS,
  slugifyWorkspaceName,
  isValidWorkspaceSlug,
  isReservedWorkspaceSlug,
  generateUniqueWorkspaceSlug,
};
