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
    console.log('Running idempotent Sprint 9A migration...');

    // 1. Add SECURITY_ADJUST to payment_method ENUM (must run outside transaction block on older PG)
    await client.query(
      `ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'SECURITY_ADJUST';`
    );
    console.log("Ensured payment_method ENUM contains 'SECURITY_ADJUST'.");

    // 2. Ensure schema drift columns exist idempotently
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT;`);
    await client.query(
      `ALTER TABLE maintenance_requests ADD COLUMN IF NOT EXISTS photo_url TEXT;`
    );
    await client.query(
      `ALTER TABLE owner_licenses ADD COLUMN IF NOT EXISTS join_code VARCHAR(32) UNIQUE;`
    );
    console.log('Ensured photo_url and join_code columns exist.');

    // 3. Replace rigid UNIQUE (agreement_id, billing_month) on invoices with partial unique index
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
    console.log(
      "Ensured partial unique index uq_invoices_active_agreement_month (WHERE status != 'CANCELLED')."
    );

    // 4. Create append-only deletion_audit_logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS deletion_audit_logs (
        id BIGSERIAL PRIMARY KEY,
        owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        actor_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
        actor_name VARCHAR(120) NOT NULL,
        actor_role VARCHAR(30) NOT NULL,
        action_type VARCHAR(16) NOT NULL CHECK (action_type IN ('DELETE', 'VOID')),
        entity_type VARCHAR(40) NOT NULL,
        entity_id BIGINT,
        entity_code VARCHAR(40),
        summary TEXT NOT NULL,
        snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
        ip_address VARCHAR(45),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_deletion_audit_owner_created
      ON deletion_audit_logs(owner_id, created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_deletion_audit_owner_entity
      ON deletion_audit_logs(owner_id, entity_type, action_type);
    `);

    console.log('Ensured deletion_audit_logs table and indexes exist.');
    console.log('Sprint 9A migration completed successfully!');
  } catch (err) {
    console.error('Sprint 9A migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
