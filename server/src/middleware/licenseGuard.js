const { query } = require('../config/db');
const { AppError } = require('./error');

// 60-second in-memory cache keyed by owner_id
const licenseCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

function invalidateLicenseCache(ownerId) {
  if (ownerId) {
    licenseCache.delete(Number(ownerId));
  } else {
    licenseCache.clear();
  }
}

function toDateStr(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function addDaysToDateStr(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (Number(days) || 0));
  return d.toISOString().slice(0, 10);
}

function computeLicenseState(license) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const expiresStr = toDateStr(license.expires_at);
  const graceDays = Number(license.grace_days ?? 7);
  const graceEndStr = addDaysToDateStr(expiresStr, graceDays);

  let effectiveStatus = license.status || 'ACTIVE';
  if (effectiveStatus !== 'SUSPENDED' && effectiveStatus !== 'READ_ONLY') {
    if (todayStr > graceEndStr) {
      effectiveStatus = 'READ_ONLY';
    } else if (todayStr > expiresStr) {
      effectiveStatus = 'GRACE';
    } else {
      effectiveStatus = 'ACTIVE';
    }
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemaining = Math.ceil(
    (new Date(`${expiresStr}T00:00:00Z`).getTime() - new Date(`${todayStr}T00:00:00Z`).getTime()) / msPerDay
  );

  return {
    effectiveStatus,
    expiresAt: expiresStr,
    graceEndAt: graceEndStr,
    daysRemaining,
  };
}

async function getCachedLicense(ownerId) {
  const key = Number(ownerId);
  const now = Date.now();
  const cached = licenseCache.get(key);
  if (cached && cached.cachedUntil > now) {
    return cached.license;
  }

  const res = await query(
    `SELECT * FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
    [key]
  );
  const license = res.rows[0] || null;
  licenseCache.set(key, { license, cachedUntil: now + CACHE_TTL_MS });

  if (licenseCache.size > 1000) {
    for (const [k, v] of licenseCache.entries()) {
      if (v.cachedUntil <= now) licenseCache.delete(k);
    }
  }

  return license;
}

const SKIP_PREFIXES = [
  '/api/v1/auth',
  '/api/v1/license',
  '/api/v1/super-admin',
];

async function licenseGuard(req, res, next) {
  try {
    if (!req.user) return next();
    if (req.user.role === 'SUPER_ADMIN') return next();

    const path = req.originalUrl || req.url || '';
    if (SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) {
      return next();
    }

    // Unlinked pending tenant (self-onboarding before owner approval) has no owner_id yet
    if (!req.user.owner_id) {
      return next();
    }

    const license = await getCachedLicense(req.user.owner_id);
    if (!license) {
      req.licenseStatus = 'ACTIVE';
      req.licenseExpiresAt = null;
      return next();
    }

    const { effectiveStatus, expiresAt } = computeLicenseState(license);
    req.licenseStatus = effectiveStatus;
    req.licenseExpiresAt = expiresAt;

    if (effectiveStatus === 'SUSPENDED') {
      return next(
        new AppError(
          'Your workspace license has been suspended. Please contact support.',
          403,
          [],
          'LICENSE_SUSPENDED'
        )
      );
    }

    if (effectiveStatus === 'READ_ONLY') {
      const method = (req.method || 'GET').toUpperCase();
      if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
        return next();
      }
      return next(
        new AppError(
          'Maintenance license expired. Workspace is in Read-Only mode. Please renew your maintenance license.',
          402,
          [],
          'MAINTENANCE_EXPIRED'
        )
      );
    }

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  licenseGuard,
  invalidateLicenseCache,
  computeLicenseState,
  getCachedLicense,
};
