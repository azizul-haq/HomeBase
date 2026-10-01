const { Pool } = require('pg');
const { DATABASE_URL, NODE_ENV } = require('./env');

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: (DATABASE_URL && (DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('sslmode=require'))) || NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  checkHealth: async () => {
    try {
      const res = await pool.query('SELECT NOW()');
      return { connected: true, timestamp: res.rows[0].now };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  },
};
