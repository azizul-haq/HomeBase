const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { supabaseAdmin } = require('../src/config/supabase');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: (connectionString && (connectionString.includes('supabase.co') || connectionString.includes('sslmode=require'))) || process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('1. Ensuring SUPER_ADMIN exists in user_role enum...');
    await client.query(`ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'SUPER_ADMIN'`);

    console.log('2. Creating owner_licenses and maintenance_payments tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS owner_licenses (
        id BIGSERIAL PRIMARY KEY,
        owner_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        workspace_name VARCHAR(150),
        logo_url TEXT,
        billing_cycle VARCHAR(20) NOT NULL DEFAULT 'YEARLY' CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
        setup_fee_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
        maintenance_fee NUMERIC(12,2) NOT NULL DEFAULT 10000,
        max_units INTEGER NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'GRACE', 'READ_ONLY', 'SUSPENDED')),
        expires_at DATE NOT NULL,
        grace_days INTEGER NOT NULL DEFAULT 7,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS maintenance_payments (
        id BIGSERIAL PRIMARY KEY,
        owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
        amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
        payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('BKASH', 'NAGAD', 'BANK', 'CASH')),
        trx_id VARCHAR(100) NOT NULL,
        sender_phone VARCHAR(30),
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
        admin_note TEXT,
        approved_by BIGINT NULL REFERENCES users(id),
        approved_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_owner_licenses_status_expires ON owner_licenses(status, expires_at);
      CREATE INDEX IF NOT EXISTS idx_maintenance_payments_owner_status ON maintenance_payments(owner_id, status);
    `);

    console.log('3. Backfilling active 1-year licenses for existing OWNER users...');
    const backfillRes = await client.query(`
      INSERT INTO owner_licenses (owner_id, workspace_name, billing_cycle, setup_fee_paid, maintenance_fee, status, expires_at, grace_days)
      SELECT
        u.id,
        COALESCE(NULLIF(TRIM(u.name), ''), 'Workspace') || '''s Workspace',
        'YEARLY',
        0,
        10000,
        'ACTIVE',
        (CURRENT_DATE + INTERVAL '1 year')::date,
        7
      FROM users u
      WHERE u.role = 'OWNER'
        AND NOT EXISTS (
          SELECT 1 FROM owner_licenses ol WHERE ol.owner_id = u.id
        )
      RETURNING owner_id;
    `);
    console.log(`   Backfilled ${backfillRes.rowCount} existing owner license(s).`);

    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL;
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD;

    if (superAdminEmail && superAdminPassword) {
      console.log(`4. Seeding SUPER_ADMIN user (${superAdminEmail})...`);
      const existingDb = await client.query(`SELECT id, auth_user_id, role FROM users WHERE email = $1`, [superAdminEmail]);

      let authUserId = existingDb.rows[0]?.auth_user_id || null;

      if (!authUserId) {
        const { data: createdAuth, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: superAdminEmail,
          password: superAdminPassword,
          email_confirm: true,
          user_metadata: {
            full_name: 'Super Admin',
            role: 'SUPER_ADMIN',
          },
        });

        if (createErr) {
          // Might already exist in Supabase Auth
          const { data: listData, error: listErr } = await supabaseAdmin.auth.admin.listUsers();
          if (listErr) throw listErr;
          const found = listData.users.find((u) => u.email?.toLowerCase() === superAdminEmail.toLowerCase());
          if (!found) throw createErr;
          authUserId = found.id;
        } else {
          authUserId = createdAuth.user.id;
        }
      }

      if (existingDb.rows.length > 0) {
        await client.query(
          `UPDATE users SET role = 'SUPER_ADMIN', owner_id = NULL, auth_user_id = COALESCE(auth_user_id, $1), is_active = true, updated_at = NOW() WHERE id = $2`,
          [authUserId, existingDb.rows[0].id]
        );
        console.log('   Updated existing user to SUPER_ADMIN.');
      } else {
        await client.query(
          `INSERT INTO users (auth_user_id, owner_id, name, email, role, is_active) VALUES ($1, NULL, 'Super Admin', $2, 'SUPER_ADMIN', true)`,
          [authUserId, superAdminEmail]
        );
        console.log('   Created SUPER_ADMIN user.');
      }
    } else {
      console.log('4. Skipping SUPER_ADMIN seed (SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD not set in .env).');
    }

    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
