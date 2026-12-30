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

const SEEDED_PLANS = [
  {
    slug: 'starter',
    name: 'Starter',
    tagline: 'Single-building owners moving off paper registers and Excel.',
    badge_text: 'Up to 20 units',
    max_units: 20,
    max_buildings: 2,
    setup_fee: 12000,
    monthly_fee: 1000,
    yearly_fee: 10000,
    is_custom: false,
    is_popular: false,
    sort_order: 1,
    features: [
      'Up to 2 buildings & 20 rentable units with vacancy tracking',
      'Metered utility billing & FIFO rent collection',
      'NID KYC & Resident Portal with Join Code + QR',
      '4 official Executive Teal PDF formats',
      'bKash, Nagad & bank maintenance renewals',
    ],
  },
  {
    slug: 'growth',
    name: 'Growth',
    tagline: 'Multi-building landlords with a property manager & field staff.',
    badge_text: 'Up to 50 units',
    max_units: 50,
    max_buildings: 10,
    setup_fee: 18000,
    monthly_fee: 1800,
    yearly_fee: 18000,
    is_custom: false,
    is_popular: true,
    sort_order: 2,
    features: [
      'Up to 10 buildings & 50 units with zero per-tenant fees',
      'Granular Manager & Maintenance Staff RBAC',
      'Mechanics directory & auto-linked repair expenses',
      'Owner-only Deletion & Void audit trail + lease expiry alerts',
      'Workspace branding & custom Join Code management',
    ],
  },
  {
    slug: 'enterprise',
    name: 'Enterprise',
    tagline: 'High-volume residential portfolios with custom capacity.',
    badge_text: '100+ units',
    max_units: null,
    max_buildings: null,
    setup_fee: 0,
    monthly_fee: 0,
    yearly_fee: 0,
    is_custom: true,
    is_popular: false,
    sort_order: 3,
    features: [
      'Unlimited buildings & high-volume units',
      'Full RBAC team delegation & multi-building rent roll',
      'Official PDF statements (Invoices, Receipts, Leases & Settlements)',
      'Owner-only Deletion & Void snapshot audit log',
      'Dedicated onboarding & platform email configuration',
    ],
  },
];

async function run() {
  const client = await pool.connect();
  try {
    console.log('Running Sprint 10 pricing_plans & setup_inquiries migration...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS pricing_plans (
        id SERIAL PRIMARY KEY,
        slug VARCHAR(40) UNIQUE NOT NULL,
        name VARCHAR(80) NOT NULL,
        tagline TEXT,
        badge_text VARCHAR(60),
        max_units INTEGER NULL,
        max_buildings INTEGER NULL,
        setup_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
        monthly_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
        yearly_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
        is_custom BOOLEAN NOT NULL DEFAULT FALSE,
        features JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_popular BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS setup_inquiries (
        id BIGSERIAL PRIMARY KEY,
        full_name VARCHAR(120) NOT NULL,
        phone VARCHAR(30) NOT NULL,
        email VARCHAR(150),
        building_name VARCHAR(150),
        city VARCHAR(80),
        estimated_units VARCHAR(80),
        plan_slug VARCHAR(40) DEFAULT 'growth',
        billing_cycle VARCHAR(20) DEFAULT 'YEARLY',
        notes TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONTACTED', 'CONVERTED', 'ARCHIVED')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_setup_inquiries_status_created
      ON setup_inquiries(status, created_at DESC);
    `);

    await client.query(`
      ALTER TABLE owner_licenses
      ADD COLUMN IF NOT EXISTS plan_id INTEGER REFERENCES pricing_plans(id) ON DELETE SET NULL;
    `);
    await client.query(`
      ALTER TABLE owner_licenses
      ADD COLUMN IF NOT EXISTS max_buildings INTEGER;
    `);

    // Seed / upsert 3 honest plans
    for (const p of SEEDED_PLANS) {
      await client.query(
        `INSERT INTO pricing_plans (
           slug, name, tagline, badge_text, max_units, max_buildings,
           setup_fee, monthly_fee, yearly_fee, is_custom, features,
           is_popular, is_active, sort_order, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, TRUE, $13, NOW())
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           tagline = EXCLUDED.tagline,
           badge_text = EXCLUDED.badge_text,
           max_units = EXCLUDED.max_units,
           max_buildings = EXCLUDED.max_buildings,
           setup_fee = EXCLUDED.setup_fee,
           monthly_fee = EXCLUDED.monthly_fee,
           yearly_fee = EXCLUDED.yearly_fee,
           is_custom = EXCLUDED.is_custom,
           features = EXCLUDED.features,
           is_popular = EXCLUDED.is_popular,
           sort_order = EXCLUDED.sort_order,
           updated_at = NOW()`,
        [
          p.slug,
          p.name,
          p.tagline,
          p.badge_text,
          p.max_units,
          p.max_buildings,
          p.setup_fee,
          p.monthly_fee,
          p.yearly_fee,
          p.is_custom,
          JSON.stringify(p.features),
          p.is_popular,
          p.sort_order,
        ]
      );
    }

    const planRows = (await client.query(`SELECT id, slug FROM pricing_plans`)).rows;
    const planMap = Object.fromEntries(planRows.map((r) => [r.slug, r.id]));

    // Backfill existing seeded owners cleanly
    const azizulRes = await client.query(
      `SELECT id FROM users WHERE email = 'azizul@ams.com' AND role = 'OWNER' LIMIT 1`
    );
    const azizulId = azizulRes.rows[0]?.id;

    if (azizulId && planMap.growth) {
      await client.query(
        `UPDATE owner_licenses
         SET plan_id = $1,
             max_units = COALESCE(max_units, 50),
             max_buildings = COALESCE(max_buildings, 10),
             setup_fee_paid = CASE WHEN setup_fee_paid = 0 THEN 18000 ELSE setup_fee_paid END,
             maintenance_fee = CASE WHEN maintenance_fee IN (0, 10000) THEN 18000 ELSE maintenance_fee END,
             updated_at = NOW()
         WHERE owner_id = $2`,
        [planMap.growth, azizulId]
      );
    }

    if (planMap.starter) {
      await client.query(
        `UPDATE owner_licenses
         SET plan_id = COALESCE(plan_id, $1),
             max_units = COALESCE(max_units, 20),
             max_buildings = COALESCE(max_buildings, 2),
             setup_fee_paid = CASE WHEN setup_fee_paid = 0 THEN 12000 ELSE setup_fee_paid END,
             maintenance_fee = CASE WHEN maintenance_fee = 0 THEN 10000 ELSE maintenance_fee END,
             updated_at = NOW()
         WHERE plan_id IS NULL`,
        [planMap.starter]
      );
    }

    // Seed 2 realistic maintenance_payments if none exist yet so Revenue & Renewals Queue are live
    const payCnt = Number(
      (await client.query(`SELECT COUNT(*)::int AS cnt FROM maintenance_payments`)).rows[0]?.cnt || 0
    );
    if (payCnt === 0 && azizulId) {
      const superAdminId = (
        await client.query(`SELECT id FROM users WHERE role = 'SUPER_ADMIN' ORDER BY id ASC LIMIT 1`)
      ).rows[0]?.id || null;

      await client.query(
        `INSERT INTO maintenance_payments (
           owner_id, billing_cycle, amount, payment_method, trx_id, sender_phone,
           status, admin_note, approved_by, approved_at, created_at
         ) VALUES
           ($1, 'YEARLY', 18000, 'BKASH', 'BKH8X92K41', '01711000001', 'APPROVED', 'Verified annual Growth maintenance renewal', $2, NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days'),
           ($1, 'MONTHLY', 1800, 'NAGAD', 'NGD44M71P9', '01711000001', 'PENDING', NULL, NULL, NULL, NOW() - INTERVAL '1 day')`,
        [azizulId, superAdminId]
      );
      console.log('Seeded 2 realistic maintenance_payments rows (1 APPROVED, 1 PENDING).');
    }

    // Seed 2 realistic setup_inquiries if none exist yet
    const inqCnt = Number(
      (await client.query(`SELECT COUNT(*)::int AS cnt FROM setup_inquiries`)).rows[0]?.cnt || 0
    );
    if (inqCnt === 0) {
      await client.query(
        `INSERT INTO setup_inquiries (
           full_name, phone, email, building_name, city, estimated_units,
           plan_slug, billing_cycle, notes, status, created_at
         ) VALUES
           ('Md. Kamrul Hasan', '01819223344', 'kamrul.hasan@example.com', 'Swapnil Heights', 'Uttara, Dhaka', '36 units (2 buildings)', 'growth', 'YEARLY', 'Moving from Excel rent register; needs manager + mechanic access.', 'PENDING', NOW() - INTERVAL '2 days'),
           ('Farhana Yasmin', '01911556677', 'farhana.y@example.com', 'Greenwood Residence', 'Dhanmondi, Dhaka', '16 units', 'starter', 'YEARLY', 'Interested in Resident Portal with Join QR and PDF receipts.', 'CONTACTED', NOW() - INTERVAL '5 days')`
      );
      console.log('Seeded 2 realistic setup_inquiries rows.');
    }

    console.log('Sprint 10 migration completed successfully!');
  } catch (err) {
    console.error('Sprint 10 migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
