-- Apartment Management System (AMS) Database Schema
-- Compatible with PostgreSQL 14+

-- ENUM Types
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('OWNER', 'MANAGER', 'TENANT', 'SUPER_ADMIN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE unit_status AS ENUM ('VACANT', 'OCCUPIED', 'MAINTENANCE');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE agreement_status AS ENUM ('ACTIVE', 'EXPIRED', 'TERMINATED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE invoice_status AS ENUM ('UNPAID', 'PARTIAL', 'PAID', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('CASH', 'BANK', 'BKASH', 'NAGAD', 'CHEQUE', 'ONLINE_MOCK', 'ADVANCE_ADJUST', 'SECURITY_ADJUST');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE bill_calc AS ENUM ('FIXED', 'METERED', 'ONE_TIME');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE deposit_kind AS ENUM ('ADVANCE_RENT', 'SECURITY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE deposit_txn AS ENUM ('RECEIVED', 'ADJUSTED', 'DEDUCTED', 'REFUNDED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 1. USERS & PERMISSIONS
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    auth_user_id UUID UNIQUE,            -- References Supabase auth.users(id)
    owner_id BIGINT REFERENCES users(id), -- NULL for OWNER (self is workspace root)
    name VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash TEXT,                  -- Optional when using Supabase Auth
    role user_role NOT NULL,
    photo_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(60) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS user_permissions (
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    permission_id INT REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, permission_id)
);

-- 2. BUILDINGS, FLOORS & UNITS
CREATE TABLE IF NOT EXISTS buildings (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name VARCHAR(120) NOT NULL,
    address TEXT,
    division VARCHAR(60),
    district VARCHAR(60),
    upazila VARCHAR(60),
    total_floors INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (owner_id, name)
);

CREATE TABLE IF NOT EXISTS floors (
    id BIGSERIAL PRIMARY KEY,
    building_id BIGINT NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
    floor_no INT NOT NULL,
    label VARCHAR(40),
    UNIQUE (building_id, floor_no)
);

CREATE TABLE IF NOT EXISTS units (
    id BIGSERIAL PRIMARY KEY,
    floor_id BIGINT NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
    building_id BIGINT NOT NULL REFERENCES buildings(id),
    unit_no VARCHAR(20) NOT NULL,
    area_sqft NUMERIC(8,2),
    bedrooms INT,
    bathrooms INT,
    base_rent NUMERIC(12,2) NOT NULL CHECK (base_rent >= 0),
    status unit_status NOT NULL DEFAULT 'VACANT',
    vacant_since DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (building_id, unit_no)
);

-- 3. TENANTS & FAMILY
CREATE TABLE IF NOT EXISTS tenants (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT REFERENCES users(id),
    user_id BIGINT UNIQUE REFERENCES users(id), -- Portal login link
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    alt_phone VARCHAR(20),
    email VARCHAR(150),
    father_name VARCHAR(120),
    occupation VARCHAR(100),
    workplace VARCHAR(120),
    permanent_address TEXT,
    emergency_contact_name VARCHAR(120),
    emergency_contact_phone VARCHAR(20),
    emergency_contact_relation VARCHAR(40),
    nid_number VARCHAR(20),
    nid_image_url TEXT,
    photo_url TEXT,
    nid_verified BOOLEAN DEFAULT FALSE,
    nid_verified_by BIGINT REFERENCES users(id),
    nid_verified_at TIMESTAMPTZ,
    applied_building_id BIGINT REFERENCES buildings(id),
    applied_unit_id BIGINT REFERENCES units(id),
    applied_at TIMESTAMPTZ,
    rejection_reason TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    status VARCHAR(20) DEFAULT 'ACTIVE', -- PENDING | ACTIVE | FORMER | REJECTED
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (owner_id, nid_number)
);

CREATE TABLE IF NOT EXISTS tenant_invitations (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(150) NOT NULL,
    token VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tenant_invitations_token ON tenant_invitations(token);
CREATE INDEX IF NOT EXISTS idx_tenant_invitations_tenant ON tenant_invitations(tenant_id, status);

CREATE TABLE IF NOT EXISTS tenant_family_members (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    relation VARCHAR(40),
    age INT,
    phone VARCHAR(20),
    nid_number VARCHAR(20)
);

-- 4. AGREEMENTS & DEPOSITS
CREATE TABLE IF NOT EXISTS agreements (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    tenant_id BIGINT NOT NULL REFERENCES tenants(id),
    unit_id BIGINT NOT NULL REFERENCES units(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL CHECK (end_date > start_date),
    monthly_rent NUMERIC(12,2) NOT NULL CHECK (monthly_rent > 0),
    service_charge NUMERIC(12,2) DEFAULT 0,
    due_day INT NOT NULL DEFAULT 10 CHECK (due_day BETWEEN 1 AND 28),
    grace_days INT DEFAULT 0,
    late_fee_type VARCHAR(10) DEFAULT 'NONE', -- NONE | FIXED | PERCENT
    late_fee_value NUMERIC(10,2) DEFAULT 0,
    annual_increment_percent NUMERIC(5,2) DEFAULT 0,
    advance_months INT DEFAULT 0,
    security_deposit NUMERIC(12,2) DEFAULT 0,
    status agreement_status NOT NULL DEFAULT 'ACTIVE',
    terminated_at DATE,
    termination_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exactly one active agreement per unit
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_agreement_per_unit ON agreements(unit_id) WHERE status = 'ACTIVE';

CREATE TABLE IF NOT EXISTS deposit_transactions (
    id BIGSERIAL PRIMARY KEY,
    agreement_id BIGINT NOT NULL REFERENCES agreements(id),
    kind deposit_kind NOT NULL,
    txn deposit_txn NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    invoice_id BIGINT,
    note TEXT,
    txn_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. BILLING & METERS
CREATE TABLE IF NOT EXISTS bill_types (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name VARCHAR(60) NOT NULL,
    calc bill_calc NOT NULL,
    default_amount NUMERIC(12,2) DEFAULT 0,
    fixed_service_charge NUMERIC(12,2) DEFAULT 0,
    is_system BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    UNIQUE (owner_id, name)
);

CREATE TABLE IF NOT EXISTS agreement_bills (
    agreement_id BIGINT REFERENCES agreements(id) ON DELETE CASCADE,
    bill_type_id BIGINT REFERENCES bill_types(id),
    override_amount NUMERIC(12,2),
    PRIMARY KEY (agreement_id, bill_type_id)
);

CREATE TABLE IF NOT EXISTS meter_readings (
    id BIGSERIAL PRIMARY KEY,
    unit_id BIGINT NOT NULL REFERENCES units(id),
    bill_type_id BIGINT NOT NULL REFERENCES bill_types(id),
    billing_month DATE NOT NULL,
    previous_reading NUMERIC(12,2) NOT NULL,
    current_reading NUMERIC(12,2) NOT NULL,
    units_consumed NUMERIC(12,2) GENERATED ALWAYS AS (current_reading - previous_reading) STORED,
    recorded_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (current_reading >= previous_reading),
    UNIQUE (unit_id, bill_type_id, billing_month)
);

CREATE TABLE IF NOT EXISTS invoices (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    invoice_no VARCHAR(30) UNIQUE NOT NULL,
    agreement_id BIGINT NOT NULL REFERENCES agreements(id),
    tenant_id BIGINT NOT NULL REFERENCES tenants(id),
    unit_id BIGINT NOT NULL REFERENCES units(id),
    building_id BIGINT NOT NULL REFERENCES buildings(id),
    billing_month DATE NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
    late_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    late_fee_applied BOOLEAN DEFAULT FALSE,
    discount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    status invoice_status NOT NULL DEFAULT 'UNPAID',
    cancelled_reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (paid_amount <= total)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_active_agreement_month ON invoices(agreement_id, billing_month) WHERE status != 'CANCELLED';

CREATE TABLE IF NOT EXISTS invoice_items (
    id BIGSERIAL PRIMARY KEY,
    invoice_id BIGINT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    item_type VARCHAR(20) NOT NULL, -- RENT | SERVICE_CHARGE | BILL | ADJUSTMENT
    bill_type_id BIGINT REFERENCES bill_types(id),
    description VARCHAR(200) NOT NULL,
    quantity NUMERIC(12,2) DEFAULT 1,
    unit_price NUMERIC(12,2) DEFAULT 0,
    amount NUMERIC(12,2) NOT NULL
);

-- 6. PAYMENTS & RECEIPTS
CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    invoice_id BIGINT NOT NULL REFERENCES invoices(id),
    tenant_id BIGINT NOT NULL REFERENCES tenants(id),
    receipt_no VARCHAR(30) UNIQUE NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    method payment_method NOT NULL,
    reference_no VARCHAR(80),
    paid_on DATE NOT NULL DEFAULT CURRENT_DATE,
    received_by BIGINT REFERENCES users(id),
    note TEXT,
    is_void BOOLEAN DEFAULT FALSE,
    void_reason TEXT,
    voided_by BIGINT REFERENCES users(id),
    voided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. EXPENSES
CREATE TABLE IF NOT EXISTS expense_categories (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name VARCHAR(60) NOT NULL,
    UNIQUE (owner_id, name)
);

CREATE TABLE IF NOT EXISTS expenses (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    building_id BIGINT REFERENCES buildings(id),
    category_id BIGINT NOT NULL REFERENCES expense_categories(id),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL,
    description TEXT,
    paid_to VARCHAR(120),
    maintenance_request_id BIGINT,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. OPERATIONS
CREATE TABLE IF NOT EXISTS mechanics (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name VARCHAR(120) NOT NULL,
    skill VARCHAR(60) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    building_id BIGINT NOT NULL REFERENCES buildings(id),
    unit_id BIGINT REFERENCES units(id),
    raised_by BIGINT NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(40),
    priority VARCHAR(10) DEFAULT 'MEDIUM', -- LOW | MEDIUM | HIGH | URGENT
    status VARCHAR(15) DEFAULT 'OPEN',     -- OPEN | ASSIGNED | IN_PROGRESS | RESOLVED | CLOSED | CANCELLED
    mechanic_id BIGINT REFERENCES mechanics(id),
    cost NUMERIC(12,2),
    photo_url TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    tenant_id BIGINT NOT NULL REFERENCES tenants(id),
    subject VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(12) DEFAULT 'OPEN', -- OPEN | IN_REVIEW | RESOLVED | REJECTED
    response TEXT,
    responded_by BIGINT REFERENCES users(id),
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notices (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    building_id BIGINT REFERENCES buildings(id), -- NULL = all buildings
    title VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT FALSE,
    publish_on DATE DEFAULT CURRENT_DATE,
    expires_on DATE,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    message TEXT,
    link VARCHAR(200),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    user_id BIGINT REFERENCES users(id),
    action VARCHAR(40) NOT NULL,
    entity VARCHAR(40) NOT NULL,
    entity_id BIGINT,
    details JSONB,
    ip VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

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
CREATE INDEX IF NOT EXISTS idx_deletion_audit_owner_created ON deletion_audit_logs(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_deletion_audit_owner_entity ON deletion_audit_logs(owner_id, entity_type, action_type);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_units_building_status ON units(building_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_owner_month ON invoices(owner_id, billing_month);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_status ON invoices(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_due ON invoices(due_date) WHERE status IN ('UNPAID', 'PARTIAL');
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_owner_date ON payments(owner_id, paid_on);
CREATE INDEX IF NOT EXISTS idx_expenses_owner_date ON expenses(owner_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_tenants_name ON tenants(owner_id, lower(full_name));

-- 9. SAAS LICENSING & MAINTENANCE RENEWALS
CREATE TABLE IF NOT EXISTS pricing_plans (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(40) UNIQUE NOT NULL,
    name VARCHAR(80) NOT NULL,
    tagline TEXT,
    badge_text VARCHAR(60),
    max_units INTEGER NULL,
    max_buildings INTEGER NULL,
    setup_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    half_yearly_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    yearly_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS setup_inquiries (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(150),
    building_name VARCHAR(150),
    city VARCHAR(80),
    estimated_units VARCHAR(80),
        plan_slug VARCHAR(40) DEFAULT 'growth',
    billing_cycle VARCHAR(20) DEFAULT 'YEARLY' CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY')),
    notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONTACTED', 'CONVERTED', 'ARCHIVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_setup_inquiries_status_created ON setup_inquiries(status, created_at DESC);

CREATE TABLE IF NOT EXISTS owner_licenses (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id INTEGER REFERENCES pricing_plans(id) ON DELETE SET NULL,
    workspace_name VARCHAR(150),
    workspace_slug VARCHAR(64),
    join_code VARCHAR(32) UNIQUE,
    logo_url TEXT,
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'YEARLY' CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY')),
    setup_fee_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
    maintenance_fee NUMERIC(12,2) NOT NULL DEFAULT 10000,
    max_units INTEGER NULL,
    max_buildings INTEGER NULL,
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
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('HALF_YEARLY', 'YEARLY')),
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
CREATE UNIQUE INDEX IF NOT EXISTS uq_owner_licenses_workspace_slug ON owner_licenses (LOWER(workspace_slug)) WHERE workspace_slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_maintenance_payments_owner_status ON maintenance_payments(owner_id, status);
