const { query } = require('../config/db');

const SENSITIVE_KEYS = new Set([
  'password_hash',
  'password',
  'current_password',
  'new_password',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'auth_user_id',
  'cron_secret',
]);

function sanitizeSnapshot(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => sanitizeSnapshot(item));
  if (typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(String(key).toLowerCase())) continue;
      clean[key] = sanitizeSnapshot(val);
    }
    return clean;
  }
  return value;
}

function extractIp(req) {
  if (!req) return null;
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (fwd) {
    return String(fwd).split(',')[0].trim().slice(0, 45);
  }
  return req.ip ? String(req.ip).slice(0, 45) : null;
}

async function recordDeletionAudit({
  dbClient = null,
  ownerId,
  actor,
  actionType = 'DELETE',
  entityType,
  entityId = null,
  entityCode = null,
  summary,
  snapshot = {},
  ipAddress = null,
}) {
  if (!ownerId || !entityType || !summary) return null;

  const exec = dbClient ? (text, params) => dbClient.query(text, params) : query;
  const safeAction = String(actionType || 'DELETE').toUpperCase() === 'VOID' ? 'VOID' : 'DELETE';
  const actorId = actor?.id || null;
  const actorName = String(actor?.name || actor?.email || 'System User').slice(0, 120);
  const actorRole = String(actor?.role || 'UNKNOWN').toUpperCase().slice(0, 30);
  const cleanSnapshot = sanitizeSnapshot(snapshot || {});
  const safeIp = ipAddress ? String(ipAddress).slice(0, 45) : null;
  const safeCode = entityCode ? String(entityCode).slice(0, 40) : null;
  const numericEntityId =
    entityId !== null && entityId !== undefined && !isNaN(Number(entityId))
      ? Number(entityId)
      : null;

  const insRes = await exec(
    `INSERT INTO deletion_audit_logs (
       owner_id, actor_id, actor_name, actor_role, action_type,
       entity_type, entity_id, entity_code, summary, snapshot, ip_address
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
     RETURNING id`,
    [
      ownerId,
      actorId,
      actorName,
      actorRole,
      safeAction,
      String(entityType).slice(0, 40),
      numericEntityId,
      safeCode,
      String(summary),
      JSON.stringify(cleanSnapshot),
      safeIp,
    ]
  );

  // Instant Owner-only notification whenever a non-OWNER deletes or voids a record
  if (actorRole !== 'OWNER') {
    const label = safeCode || String(entityType);
    const title =
      safeAction === 'VOID' ? `Void Alert: ${label}` : `Deletion Alert: ${label}`;
    const verb = safeAction === 'VOID' ? 'voided/cancelled' : 'deleted';
    const message = `${actorName} (${actorRole}) ${verb} ${summary}`.slice(0, 500);

    await exec(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [ownerId, title.slice(0, 150), message, '/activity-logs?tab=deletions']
    );
  }

  return insRes.rows[0] || null;
}

module.exports = {
  sanitizeSnapshot,
  extractIp,
  recordDeletionAudit,
};
