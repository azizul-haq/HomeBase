const { query, pool } = require('../src/config/db');

async function createTable() {
  console.log('Creating tenant_invitations table...');
  try {
    await query(`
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
    `);
    console.log('✅ tenant_invitations table created successfully');
  } catch (err) {
    console.error('Error creating table:', err);
  } finally {
    await pool.end();
  }
}

createTable();
