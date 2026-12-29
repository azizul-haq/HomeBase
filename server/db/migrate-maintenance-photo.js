require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { pool, query } = require('../src/config/db');

async function migrate() {
  console.log('[migrate-maintenance-photo] Adding photo_url column to maintenance_requests...');
  await query(`
    ALTER TABLE maintenance_requests
    ADD COLUMN IF NOT EXISTS photo_url TEXT;
  `);
  console.log('[migrate-maintenance-photo] Migration completed successfully.');
}

migrate()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[migrate-maintenance-photo] Migration failed:', err);
    await pool.end().catch(() => {});
    process.exit(1);
  });
