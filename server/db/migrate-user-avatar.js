require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { pool, query } = require('../src/config/db');

async function migrate() {
  console.log('[migrate-user-avatar] Adding photo_url column to users...');
  await query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS photo_url TEXT;
  `);
  console.log('[migrate-user-avatar] Migration completed successfully.');
}

migrate()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[migrate-user-avatar] Migration failed:', err);
    await pool.end().catch(() => {});
    process.exit(1);
  });
