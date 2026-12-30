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

async function dropBillingCycleConstraints(client, tableName) {
  const res = await client.query(
    `SELECT con.conname
     FROM pg_constraint con
     JOIN pg_class rel ON rel.oid = con.conrelid
     JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
     WHERE nsp.nspname = 'public'
       AND rel.relname = $1
       AND con.contype = 'c'
       AND pg_get_constraintdef(con.oid) ILIKE '%billing_cycle%'`,
    [tableName]
  );

  for (const row of res.rows) {
    await client.query(`ALTER TABLE public."${tableName}" DROP CONSTRAINT IF EXISTS "${row.conname}"`);
  }
}

async function run() {
  const client = await pool.connect();
  try {
    console.log('Running Sprint 10B Half-Yearly (6 months) migration...');
    await client.query('BEGIN');

    // 1. Drop old CHECK constraints before migrating data
    await dropBillingCycleConstraints(client, 'owner_licenses');
    await dropBillingCycleConstraints(client, 'maintenance_payments');
    await dropBillingCycleConstraints(client, 'setup_inquiries');

    // 2. Migrate any existing 'MONTHLY' rows to 'HALF_YEARLY'
    await client.query(`UPDATE owner_licenses SET billing_cycle = 'HALF_YEARLY' WHERE billing_cycle = 'MONTHLY'`);
    await client.query(`UPDATE maintenance_payments SET billing_cycle = 'HALF_YEARLY' WHERE billing_cycle = 'MONTHLY'`);
    await client.query(`UPDATE setup_inquiries SET billing_cycle = 'HALF_YEARLY' WHERE billing_cycle = 'MONTHLY'`);

    // 3. Add updated CHECK constraints
    await client.query(`
      ALTER TABLE owner_licenses
      ADD CONSTRAINT owner_licenses_billing_cycle_check
      CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY'))
    `);
    await client.query(`
      ALTER TABLE maintenance_payments
      ADD CONSTRAINT maintenance_payments_billing_cycle_check
      CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY'))
    `);
    await client.query(`
      ALTER TABLE setup_inquiries
      ADD CONSTRAINT setup_inquiries_billing_cycle_check
      CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY'))
    `);

    // 4. Rename/migrate pricing_plans.monthly_fee -> half_yearly_fee
    const colRes = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'pricing_plans'
        AND column_name IN ('monthly_fee', 'half_yearly_fee')
    `);
    const cols = new Set(colRes.rows.map((r) => r.column_name));

    if (cols.has('monthly_fee') && !cols.has('half_yearly_fee')) {
      await client.query(`ALTER TABLE pricing_plans RENAME COLUMN monthly_fee TO half_yearly_fee`);
    } else if (!cols.has('half_yearly_fee')) {
      await client.query(`ALTER TABLE pricing_plans ADD COLUMN half_yearly_fee NUMERIC(12,2) NOT NULL DEFAULT 0`);
    } else if (cols.has('monthly_fee') && cols.has('half_yearly_fee')) {
      await client.query(`UPDATE pricing_plans SET half_yearly_fee = COALESCE(NULLIF(half_yearly_fee, 0), monthly_fee)`);
      await client.query(`ALTER TABLE pricing_plans DROP COLUMN monthly_fee`);
    }

    // 5. Update seeded Bangladesh plan fees cleanly
    await client.query(
      `UPDATE pricing_plans
       SET setup_fee = 12000, half_yearly_fee = 5500, yearly_fee = 10000, updated_at = NOW()
       WHERE slug = 'starter'`
    );
    await client.query(
      `UPDATE pricing_plans
       SET setup_fee = 18000, half_yearly_fee = 10000, yearly_fee = 18000, updated_at = NOW()
       WHERE slug = 'growth'`
    );
    await client.query(
      `UPDATE pricing_plans
       SET setup_fee = 0, half_yearly_fee = 0, yearly_fee = 0, updated_at = NOW()
       WHERE slug = 'enterprise'`
    );

    await client.query('COMMIT');
    console.log('Sprint 10B Half-Yearly migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Sprint 10B migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
