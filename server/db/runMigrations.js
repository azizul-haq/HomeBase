const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: (connectionString && (connectionString.includes('supabase.co') || connectionString.includes('sslmode=require'))) || process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false } 
    : false
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('Connecting to database...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    console.log('Applying schema.sql...');
    await client.query(schemaSql);
    console.log('Schema successfully applied!');

    // Idempotent upgrades for existing databases
    await client.query(`ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'SECURITY_ADJUST';`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT;`);
    await client.query(`ALTER TABLE maintenance_requests ADD COLUMN IF NOT EXISTS photo_url TEXT;`);
    await client.query(`ALTER TABLE owner_licenses ADD COLUMN IF NOT EXISTS join_code VARCHAR(32) UNIQUE;`);
    await client.query(`ALTER TABLE owner_licenses ADD COLUMN IF NOT EXISTS workspace_slug VARCHAR(64);`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_owner_licenses_workspace_slug ON owner_licenses (LOWER(workspace_slug)) WHERE workspace_slug IS NOT NULL;`);
    await client.query(`ALTER TABLE owner_licenses ADD COLUMN IF NOT EXISTS plan_id INTEGER REFERENCES pricing_plans(id) ON DELETE SET NULL;`);
    await client.query(`ALTER TABLE owner_licenses ADD COLUMN IF NOT EXISTS max_buildings INTEGER;`);
    await client.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'pricing_plans' AND column_name = 'monthly_fee'
        ) AND NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'pricing_plans' AND column_name = 'half_yearly_fee'
        ) THEN
          ALTER TABLE pricing_plans RENAME COLUMN monthly_fee TO half_yearly_fee;
        END IF;
      END $$;
    `);
    await client.query(`
      DO $$
      DECLARE
        constraint_rec RECORD;
      BEGIN
        FOR constraint_rec IN
          SELECT con.conname
          FROM pg_constraint con
          JOIN pg_class rel ON rel.oid = con.conrelid
          JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
          WHERE nsp.nspname = 'public'
            AND rel.relname = 'invoices'
            AND con.contype = 'u'
            AND (
              SELECT array_agg(att.attname::text ORDER BY att.attname::text)
              FROM unnest(con.conkey) AS k(attnum)
              JOIN pg_attribute att ON att.attrelid = rel.oid AND att.attnum = k.attnum
            ) = ARRAY['agreement_id', 'billing_month']
        LOOP
          EXECUTE format('ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
        END LOOP;
      END $$;
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_active_agreement_month
      ON invoices(agreement_id, billing_month)
      WHERE status != 'CANCELLED';
    `);
    console.log('Idempotent schema upgrades verified!');

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    console.log('Applying seed.sql...');
    await client.query(seedSql);
    console.log('Seed permissions successfully applied!');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
