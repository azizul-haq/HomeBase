const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { buildSlugFromWorkspace, generateUniqueJoinCode, isValidJoinCode } = require('../src/utils/joinCode');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl:
    (connectionString &&
      (connectionString.includes('supabase.co') || connectionString.includes('sslmode=require'))) ||
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('1. Adding join_code column to owner_licenses (idempotent)...');
    await client.query(`
      ALTER TABLE owner_licenses
      ADD COLUMN IF NOT EXISTS join_code VARCHAR(32);
    `);

    console.log('2. Ensuring unique constraint owner_licenses_join_code_key exists...');
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'owner_licenses_join_code_key'
        ) THEN
          ALTER TABLE owner_licenses
          ADD CONSTRAINT owner_licenses_join_code_key UNIQUE (join_code);
        END IF;
      END $$;
    `);

    console.log('3. Backfilling join_code for existing owner_licenses rows...');
    const rowsRes = await client.query(`
      SELECT
        ol.id,
        ol.owner_id,
        ol.workspace_name,
        ol.join_code,
        u.email,
        u.name
      FROM owner_licenses ol
      JOIN users u ON u.id = ol.owner_id
      ORDER BY CASE WHEN LOWER(u.email) = 'azizul@ams.com' THEN 0 ELSE 1 END, ol.owner_id ASC
    `);

    const queryFn = (sql, params) => client.query(sql, params);
    let updatedCount = 0;

    for (const row of rowsRes.rows) {
      const existing = String(row.join_code || '').trim();
      if (existing) {
        console.log(`   [SKIP] owner_id=${row.owner_id} (${row.email}) already has join_code=${existing}`);
        continue;
      }

      let code;
      if (String(row.email || '').toLowerCase() === 'azizul@ams.com') {
        const takenRes = await client.query(
          `SELECT 1 FROM owner_licenses WHERE UPPER(join_code) = 'HB-AZIZUL' AND id != $1 LIMIT 1`,
          [row.id]
        );
        code = takenRes.rows.length === 0
          ? 'HB-AZIZUL'
          : await generateUniqueJoinCode(queryFn, row.workspace_name || row.name, { forceRandomSuffix: true });
      } else {
        const slug = buildSlugFromWorkspace(row.workspace_name || row.name);
        const idSuffix = `-${row.owner_id}`;
        const candidate = `HB-${slug.slice(0, Math.max(1, 20 - 3 - idSuffix.length))}${idSuffix}`;
        const takenRes = await client.query(
          `SELECT 1 FROM owner_licenses WHERE UPPER(join_code) = UPPER($1) LIMIT 1`,
          [candidate]
        );
        if (isValidJoinCode(candidate) && takenRes.rows.length === 0) {
          code = candidate;
        } else {
          code = await generateUniqueJoinCode(queryFn, row.workspace_name || row.name, {
            forceRandomSuffix: true,
          });
        }
      }

      await client.query(
        `UPDATE owner_licenses SET join_code = $1, updated_at = NOW() WHERE id = $2`,
        [code, row.id]
      );
      updatedCount++;
      console.log(`   [SET]  owner_id=${row.owner_id} (${row.email}) -> ${code}`);
    }

    console.log(`Migration complete! Backfilled ${updatedCount} owner license(s).`);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
