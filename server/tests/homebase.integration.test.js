const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const { pool, query } = require('../src/config/db');
const { licenseGuard, invalidateLicenseCache } = require('../src/middleware/licenseGuard');

let server;
let baseUrl;

const tokens = {
  owner: null,
  manager: null,
  maintenance: null,
  tenant: null,
  superAdmin: null,
};

let ownerLoginHeaders = {};
let tenantUserId = null;
let ownInvoiceId = null;
let otherInvoiceId = null;
let ownPaymentId = null;
let otherPaymentId = null;

async function loginAs(email, password) {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  return { status: res.status, headers: res.headers, json };
}

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const ownerRes = await loginAs('azizul@ams.com', 'Password123!');
  assert.equal(ownerRes.status, 200, 'Owner demo login should succeed');
  tokens.owner = ownerRes.json.data.session.access_token;
  ownerLoginHeaders = {
    ratelimitLimit: ownerRes.headers.get('ratelimit-limit'),
    ratelimitRemaining: ownerRes.headers.get('ratelimit-remaining'),
  };

  const mgrRes = await loginAs('manager.azizul@ams.com', 'Password123!');
  assert.equal(mgrRes.status, 200, 'Property Manager demo login should succeed');
  tokens.manager = mgrRes.json.data.session.access_token;

  const maintRes = await loginAs('maint.azizul@ams.com', 'Password123!');
  assert.equal(maintRes.status, 200, 'Maintenance Staff demo login should succeed');
  tokens.maintenance = maintRes.json.data.session.access_token;

  const tenantRes = await loginAs('tanvir.ahmed@ams.com', 'Password123!');
  assert.equal(tenantRes.status, 200, 'Tenant demo login should succeed');
  tokens.tenant = tenantRes.json.data.session.access_token;
  tenantUserId = tenantRes.json.data.user.id;

  const saEmail = process.env.SUPER_ADMIN_EMAIL;
  const saPass = process.env.SUPER_ADMIN_PASSWORD;
  assert.ok(saEmail && saPass, 'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set');
  const saRes = await loginAs(saEmail, saPass);
  assert.equal(saRes.status, 200, 'Super Admin login should succeed');
  assert.equal(saRes.json.data.user.role, 'SUPER_ADMIN');
  tokens.superAdmin = saRes.json.data.session.access_token;

  // Lookup own and other tenant invoice/payment IDs
  const tRow = await query('SELECT id, owner_id FROM tenants WHERE user_id = $1 LIMIT 1', [tenantUserId]);
  assert.ok(tRow.rows[0], 'Tenant profile row must exist for tanvir.ahmed@ams.com');
  const { id: tenantId, owner_id: ownerId } = tRow.rows[0];

  ownInvoiceId = (await query('SELECT id FROM invoices WHERE tenant_id = $1 ORDER BY id DESC LIMIT 1', [tenantId])).rows[0]?.id;
  otherInvoiceId = (await query('SELECT id FROM invoices WHERE owner_id = $1 AND tenant_id != $2 ORDER BY id DESC LIMIT 1', [ownerId, tenantId])).rows[0]?.id;
  ownPaymentId = (await query('SELECT id FROM payments WHERE tenant_id = $1 ORDER BY id DESC LIMIT 1', [tenantId])).rows[0]?.id;
  otherPaymentId = (await query('SELECT id FROM payments WHERE owner_id = $1 AND tenant_id != $2 ORDER BY id DESC LIMIT 1', [ownerId, tenantId])).rows[0]?.id;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

describe('1. Health & Auth Rate Limit', () => {
  it('returns 200 and db=connected on GET /api/v1/health', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.db, 'connected');
  });

  it('returns public signup config on GET /api/v1/auth/config', async () => {
    const res = await fetch(`${baseUrl}/auth/config`);
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(typeof json.data.allow_public_owner_signup, 'boolean');
  });

  it('sets RateLimit headers on POST /api/v1/auth/login and issues tokens for all 5 roles', () => {
    assert.equal(ownerLoginHeaders.ratelimitLimit, '20');
    assert.ok(ownerLoginHeaders.ratelimitRemaining !== null);
    assert.ok(tokens.owner);
    assert.ok(tokens.manager);
    assert.ok(tokens.maintenance);
    assert.ok(tokens.tenant);
    assert.ok(tokens.superAdmin);
  });
});

describe('2. Tenant Isolation & IDOR Protection', () => {
  it('blocks TENANT with 403 on workspace list endpoints', async () => {
    const headers = { Authorization: `Bearer ${tokens.tenant}` };
    const endpoints = ['/tenants', '/agreements', '/payments', '/buildings', '/units', '/bill-types', '/invoices'];
    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`, { headers });
      assert.equal(res.status, 403, `Expected 403 for TENANT GET ${ep}, got ${res.status}`);
    }
  });

  it('allows TENANT to download own invoice PDF and blocks another tenant invoice PDF', async () => {
    assert.ok(ownInvoiceId && otherInvoiceId, 'Seeded own & other invoices are required');
    const headers = { Authorization: `Bearer ${tokens.tenant}` };

    const ownRes = await fetch(`${baseUrl}/invoices/${ownInvoiceId}/pdf`, { headers });
    assert.equal(ownRes.status, 200);
    assert.match(ownRes.headers.get('content-type') || '', /application\/pdf/);
    const buf = Buffer.from(await ownRes.arrayBuffer());
    assert.equal(buf.slice(0, 5).toString(), '%PDF-');

    const otherRes = await fetch(`${baseUrl}/invoices/${otherInvoiceId}/pdf`, { headers });
    assert.equal(otherRes.status, 403);
  });

  it('allows TENANT to download own money receipt PDF and blocks another tenant receipt PDF', async () => {
    assert.ok(ownPaymentId && otherPaymentId, 'Seeded own & other payments are required');
    const headers = { Authorization: `Bearer ${tokens.tenant}` };

    const ownRes = await fetch(`${baseUrl}/payments/${ownPaymentId}/receipt/pdf`, { headers });
    assert.equal(ownRes.status, 200);
    assert.match(ownRes.headers.get('content-type') || '', /application\/pdf/);
    const buf = Buffer.from(await ownRes.arrayBuffer());
    assert.equal(buf.slice(0, 5).toString(), '%PDF-');

    const otherRes = await fetch(`${baseUrl}/payments/${otherPaymentId}/receipt/pdf`, { headers });
    assert.equal(otherRes.status, 403);
  });
});

describe('3. Maintenance Staff Role Boundary', () => {
  it('allows Maintenance Staff access to maintenance, complaints, and notices', async () => {
    const headers = { Authorization: `Bearer ${tokens.maintenance}` };
    for (const ep of ['/maintenance', '/complaints', '/notices']) {
      const res = await fetch(`${baseUrl}${ep}`, { headers });
      assert.equal(res.status, 200, `Expected 200 for Maintenance Staff GET ${ep}, got ${res.status}`);
    }
  });

  it('blocks Maintenance Staff with 403 from billing, tenant, staff, and audit endpoints', async () => {
    const headers = { Authorization: `Bearer ${tokens.maintenance}` };
    for (const ep of ['/tenants', '/payments', '/invoices', '/staff', '/activity-logs']) {
      const res = await fetch(`${baseUrl}${ep}`, { headers });
      assert.equal(res.status, 403, `Expected 403 for Maintenance Staff GET ${ep}, got ${res.status}`);
    }
  });
});

describe('4. Financial & Billing Integrity', () => {
  it('returns real non-zero monthly_rent_roll on GET /api/v1/buildings', async () => {
    const res = await fetch(`${baseUrl}/buildings`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(json.data) && json.data.length > 0);
    const totalRentRoll = json.data.reduce((s, b) => s + Number(b.monthly_rent_roll || 0), 0);
    assert.ok(totalRentRoll > 0, `Expected non-zero rent roll, got ${totalRentRoll}`);
  });

  it('returns structured missing-meter diagnostics on GET /api/v1/invoices/precheck', async () => {
    const ym = new Date().toISOString().slice(0, 7);
    const res = await fetch(`${baseUrl}/invoices/precheck?billing_month=${ym}`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(typeof json.data.missing_count, 'number');
    assert.ok(Array.isArray(json.data.units));
  });

  it('returns 13 clean delegatable permission codes without staff.manage', async () => {
    const res = await fetch(`${baseUrl}/staff/permissions`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.data.length, 13);
    assert.equal(json.data.some((p) => p.code === 'staff.manage'), false);
  });
});

describe('5. SaaS License Guard Middleware', () => {
  it('enforces 402 on POST in READ_ONLY mode (allowing GET) and 403 in SUSPENDED mode', async () => {
    const tempEmail = `license.test.${Date.now()}@homebase.local`;
    let tempOwnerId = null;

    const invokeGuard = (req) =>
      new Promise((resolve) => {
        licenseGuard(req, {}, (err) => resolve(err || null));
      });

    try {
      const userRes = await query(
        `INSERT INTO users (name, email, role, is_active) VALUES ('Temp License Test', $1, 'OWNER', TRUE) RETURNING id`,
        [tempEmail]
      );
      tempOwnerId = userRes.rows[0].id;

      await query(
        `INSERT INTO owner_licenses (owner_id, workspace_name, billing_cycle, status, expires_at, grace_days)
         VALUES ($1, 'Temp Test Workspace', 'YEARLY', 'READ_ONLY', (CURRENT_DATE - INTERVAL '20 days')::date, 7)`,
        [tempOwnerId]
      );
      invalidateLicenseCache(tempOwnerId);

      // READ_ONLY allows GET
      const getErr = await invokeGuard({
        user: { id: tempOwnerId, owner_id: tempOwnerId, role: 'OWNER' },
        method: 'GET',
        originalUrl: '/api/v1/buildings',
      });
      assert.equal(getErr, null, 'GET should pass in READ_ONLY mode');

      // READ_ONLY blocks POST with 402 MAINTENANCE_EXPIRED
      const postErr = await invokeGuard({
        user: { id: tempOwnerId, owner_id: tempOwnerId, role: 'OWNER' },
        method: 'POST',
        originalUrl: '/api/v1/buildings',
      });
      assert.ok(postErr, 'POST should be blocked in READ_ONLY mode');
      assert.equal(postErr.statusCode, 402);
      assert.equal(postErr.errorCode, 'MAINTENANCE_EXPIRED');

      // Switch to SUSPENDED and invalidate cache
      await query(`UPDATE owner_licenses SET status = 'SUSPENDED' WHERE owner_id = $1`, [tempOwnerId]);
      invalidateLicenseCache(tempOwnerId);

      const suspErr = await invokeGuard({
        user: { id: tempOwnerId, owner_id: tempOwnerId, role: 'OWNER' },
        method: 'GET',
        originalUrl: '/api/v1/buildings',
      });
      assert.ok(suspErr, 'GET should be blocked in SUSPENDED mode');
      assert.equal(suspErr.statusCode, 403);
      assert.equal(suspErr.errorCode, 'LICENSE_SUSPENDED');
    } finally {
      if (tempOwnerId) {
        invalidateLicenseCache(tempOwnerId);
        await query('DELETE FROM users WHERE id = $1', [tempOwnerId]);
      }
    }
  });
});
