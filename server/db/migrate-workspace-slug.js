const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { generateUniqueWorkspaceSlug } = require('../src/utils/slugifyWorkspace');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl:
    (connectionString &&
      (connectionString.includes('supabase.co') ||
        connectionString.includes('sslmode=require'))) ||
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('Running workspace_slug migration & backfill...');
    await client.query('BEGIN');

    await client.query(`
      ALTER TABLE owner_licenses
      ADD COLUMN IF NOT EXISTS workspace_slug VARCHAR(64);
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_owner_licenses_workspace_slug
      ON owner_licenses (LOWER(workspace_slug))
      WHERE workspace_slug IS NOT NULL;
    `);

    const missingRes = await client.query(`
      SELECT id, owner_id, workspace_name, join_code
      FROM owner_licenses
      WHERE workspace_slug IS NULL OR TRIM(workspace_slug) = ''
      ORDER BY id ASC
    `);

    for (const row of missingRes.rows) {
      const source = row.workspace_name || row.join_code || `building-${row.owner_id}`;
      const slug = await generateUniqueWorkspaceSlug(
        (sql, params) => client.query(sql, params),
        source,
        row.owner_id
      );
      await client.query(
        `UPDATE owner_licenses SET workspace_slug = $1, updated_at = NOW() WHERE id = $2`,
        [slug, row.id]
      );
      console.log(`   Backfilled owner_id=${row.owner_id} (${row.join_code}) -> ${slug}`);
    }

    await client.query('COMMIT');
    console.log(`workspace_slug migration completed (${missingRes.rowCount} backfilled).`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('workspace_slug migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
