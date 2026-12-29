const crypto = require('crypto');

const JOIN_CODE_REGEX = /^[A-Z0-9][A-Z0-9-]{2,18}[A-Z0-9]$/;

function normalizeJoinCode(value) {
  return String(value || '').trim().toUpperCase();
}

function isValidJoinCode(value) {
  return JOIN_CODE_REGEX.test(normalizeJoinCode(value));
}

function buildSlugFromWorkspace(workspaceName) {
  const cleaned = String(workspaceName || '')
    .replace(/['’]s\s+workspace$/i, '')
    .replace(/\bworkspace\b$/i, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 10);
  return cleaned || 'PROP';
}

function randomSuffix(length = 4) {
  return crypto
    .randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .toUpperCase()
    .slice(0, length);
}

/**
 * Generates a unique workspace Join Code against owner_licenses.
 * Accepts any queryFn with signature (sql, params) => Promise<{ rows }>.
 */
async function generateUniqueJoinCode(queryFn, workspaceName, { forceRandomSuffix = false } = {}) {
  const slug = buildSlugFromWorkspace(workspaceName);

  const isTaken = async (candidate) => {
    const res = await queryFn(
      `SELECT 1 FROM owner_licenses WHERE UPPER(join_code) = $1 LIMIT 1`,
      [candidate]
    );
    return res.rows.length > 0;
  };

  if (!forceRandomSuffix) {
    const baseCandidate = `HB-${slug}`.slice(0, 20);
    if (isValidJoinCode(baseCandidate) && !(await isTaken(baseCandidate))) {
      return baseCandidate;
    }
  }

  for (let i = 0; i < 12; i++) {
    const candidate = `HB-${slug.slice(0, 10)}-${randomSuffix(4)}`;
    if (isValidJoinCode(candidate) && !(await isTaken(candidate))) {
      return candidate;
    }
  }

  return `HB-${randomSuffix(8)}`;
}

module.exports = {
  JOIN_CODE_REGEX,
  normalizeJoinCode,
  isValidJoinCode,
  buildSlugFromWorkspace,
  generateUniqueJoinCode,
};
