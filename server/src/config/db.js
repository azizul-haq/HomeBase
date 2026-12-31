const { Pool } = require('pg');
const { DATABASE_URL, NODE_ENV } = require('./env');

function resolveConnectionString(rawUrl) {
  if (!rawUrl || process.env.DB_POOL_MODE === 'session') return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname.endsWith('.pooler.supabase.com') &&
      (parsed.port === '' || parsed.port === '5432')
    ) {
      // Switch Supabase Supavisor from session mode (5432, max 15 clients)
      // to transaction mode (6543, high concurrency for serverless deployments).
      parsed.port = '6543';
      return parsed.toString();
    }
    return rawUrl;
  } catch (_) {
    return rawUrl;
  }
}

const isServerless = Boolean(process.env.VERCEL);

const pool = new Pool({
  connectionString: resolveConnectionString(DATABASE_URL),
  max: Number(process.env.DB_POOL_MAX) || (isServerless ? 3 : 5),
  idleTimeoutMillis: isServerless ? 5000 : 30000,
  connectionTimeoutMillis: 10000,
  keepAlive: true,
  allowExitOnIdle: true,
  ssl:
    (DATABASE_URL && (DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('sslmode=require'))) ||
    NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

function isTransientPoolError(err) {
  if (!err) return false;
  const msg = String(err.message || '');
  return (
    err.code === 'XX000' ||
    err.code === '57P01' ||
    err.code === '57P02' ||
    err.code === '57P03' ||
    err.code === 'ECONNRESET' ||
    err.code === 'ETIMEDOUT' ||
    err.code === 'EPIPE' ||
    msg.includes('EMAXCONNSESSION') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('Connection terminated')
  );
}

async function queryWithRetry(text, params) {
  const delays = [150, 350];
  let lastErr;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      lastErr = err;
      if (attempt < delays.length && isTransientPoolError(err)) {
        await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

module.exports = {
  pool,
  query: queryWithRetry,
  getClient: () => pool.connect(),
  checkHealth: async () => {
    try {
      const res = await queryWithRetry('SELECT NOW()');
      return { connected: true, timestamp: res.rows[0].now };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  },
};
