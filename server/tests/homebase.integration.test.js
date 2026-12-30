const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const { pool, query } = require('../src/config/db');
const { licenseGuard, invalidateLicenseCache } = require('../src/middleware/licenseGuard');
const { formatEntityId } = require('../src/utils/entityId');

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

describe('6. Sprint 4-6 Security, Entity IDs & Portal Coverage', () => {
  it('returns meter reading grid rows on GET /api/v1/meter-readings for Owner', async () => {
    const headers = { Authorization: `Bearer ${tokens.owner}` };
    const bJson = await (await fetch(`${baseUrl}/buildings`, { headers })).json();
    const btJson = await (await fetch(`${baseUrl}/bill-types`, { headers })).json();
    const bId = bJson.data?.[0]?.id;
    const meteredBt = (btJson.data || []).find((x) => x.calc === 'METERED');
    assert.ok(bId && meteredBt, 'Seeded building and metered bill type required');

    const ym = new Date().toISOString().slice(0, 7);
    const res = await fetch(
      `${baseUrl}/meter-readings?building_id=${bId}&bill_type_id=${meteredBt.id}&billing_month=${ym}`,
      { headers }
    );
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(json.data?.readings) && json.data.readings.length > 0);
  });

  it('blocks TENANT with 403 on GET /api/v1/notices while allowing Owner and Manager', async () => {
    const tRes = await fetch(`${baseUrl}/notices`, { headers: { Authorization: `Bearer ${tokens.tenant}` } });
    assert.equal(tRes.status, 403);
    const oRes = await fetch(`${baseUrl}/notices`, { headers: { Authorization: `Bearer ${tokens.owner}` } });
    assert.equal(oRes.status, 200);
    const mRes = await fetch(`${baseUrl}/notices`, { headers: { Authorization: `Bearer ${tokens.manager}` } });
    assert.equal(mRes.status, 200);
  });

  it('matches exact records when searching by formatted Entity IDs', async () => {
    const headers = { Authorization: `Bearer ${tokens.owner}` };
    const checks = [
      ['/buildings', 'building'],
      ['/units', 'unit'],
      ['/tenants', 'tenant'],
      ['/agreements', 'agreement'],
      ['/expenses', 'expense'],
    ];

    for (const [ep, type] of checks) {
      const listJson = await (await fetch(`${baseUrl}${ep}?limit=1`, { headers })).json();
      const first = listJson.data?.[0];
      assert.ok(first, `Expected at least 1 row for ${ep}`);
      const code = formatEntityId(type, first.id);
      const searchRes = await fetch(`${baseUrl}${ep}?search=${encodeURIComponent(code)}`, { headers });
      const searchJson = await searchRes.json();
      assert.equal(searchRes.status, 200);
      assert.ok(
        (searchJson.data || []).some((row) => Number(row.id) === Number(first.id)),
        `Expected ${ep}?search=${code} to return id=${first.id}`
      );
    }
  });

  it('prevents verified TENANT lockout and updates only safe profile fields', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.tenant}`,
      'Content-Type': 'application/json',
    };
    const origRow = (
      await query('SELECT status, nid_verified, occupation FROM tenants WHERE user_id = $1 LIMIT 1', [tenantUserId])
    ).rows[0];
    assert.ok(origRow && origRow.status === 'ACTIVE');

    const blockRes = await fetch(`${baseUrl}/portal/submit-onboarding`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ full_name: 'Lockout Attempt', phone: '01711234501' }),
    });
    assert.equal(blockRes.status, 400);

    const patchRes = await fetch(`${baseUrl}/portal/profile`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        occupation: 'Senior QA Engineer',
        status: 'PENDING',
        nid_verified: false,
      }),
    });
    const patchJson = await patchRes.json();
    assert.equal(patchRes.status, 200);
    assert.equal(patchJson.data.occupation, 'Senior QA Engineer');
    assert.equal(patchJson.data.status, 'ACTIVE');
    assert.equal(patchJson.data.nid_verified, true);

    // Restore original occupation
    await fetch(`${baseUrl}/portal/profile`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ occupation: origRow.occupation || '' }),
    });
  });

  it('serves lease details and meter reading history to verified TENANT', async () => {
    const headers = { Authorization: `Bearer ${tokens.tenant}` };

    const leaseRes = await fetch(`${baseUrl}/portal/lease-details`, { headers });
    const leaseJson = await leaseRes.json();
    assert.equal(leaseRes.status, 200);
    assert.ok(leaseJson.data.lease && leaseJson.data.deposits && Array.isArray(leaseJson.data.utility_bills));

    const mrRes = await fetch(`${baseUrl}/portal/meter-readings`, { headers });
    const mrJson = await mrRes.json();
    assert.equal(mrRes.status, 200);
    assert.ok(Array.isArray(mrJson.data) && mrJson.data.length > 0);
    assert.ok(mrJson.data[0].units_consumed !== undefined && mrJson.data[0].calculated_cost !== undefined);
  });

  it('allows Maintenance Staff scoped complaint-targets while blocking GET /tenants', async () => {
    const headers = { Authorization: `Bearer ${tokens.maintenance}` };
    const ctRes = await fetch(`${baseUrl}/operations/complaint-targets`, { headers });
    const ctJson = await ctRes.json();
    assert.equal(ctRes.status, 200);
    assert.ok(Array.isArray(ctJson.data) && ctJson.data.length > 0);
    assert.deepEqual(
      Object.keys(ctJson.data[0]).sort(),
      ['building_name', 'full_name', 'tenant_id', 'unit_no']
    );

    const tRes = await fetch(`${baseUrl}/tenants`, { headers });
    assert.equal(tRes.status, 403);
  });
});

describe('7. Sprint 7A: Join Code Privacy & Agreement/Settlement PDFs', () => {
  it('enforces Join Code scoping on GET /api/v1/portal/available-buildings', async () => {
    const headers = { Authorization: `Bearer ${tokens.tenant}` };

    const ownerRow = (await query(`SELECT id FROM users WHERE email = 'azizul@ams.com' LIMIT 1`)).rows[0];
    assert.ok(ownerRow, 'Seeded owner azizul@ams.com is required');

    const validRes = await fetch(`${baseUrl}/portal/available-buildings?join_code=HB-AZIZUL`, { headers });
    const validJson = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(validJson.data.join_code, 'HB-AZIZUL');
    assert.ok(validJson.data.workspace_name);
    assert.ok(Array.isArray(validJson.data.buildings) && validJson.data.buildings.length > 0);
    for (const b of validJson.data.buildings) {
      assert.equal(String(b.owner_id), String(ownerRow.id));
    }

    const invalidRes = await fetch(`${baseUrl}/portal/available-buildings?join_code=INVALID99`, { headers });
    const invalidJson = await invalidRes.json();
    assert.equal(invalidRes.status, 404);
    assert.match(invalidJson.message, /No property found for that Join Code/i);

    const missingRes = await fetch(`${baseUrl}/portal/available-buildings`, { headers });
    assert.equal(missingRes.status, 400);
  });

  it('allows Owner and owning Tenant to download agreement PDF while blocking other Tenants', async () => {
    const tRow = (await query(`SELECT id, owner_id FROM tenants WHERE user_id = $1 LIMIT 1`, [tenantUserId])).rows[0];
    assert.ok(tRow);
    const ownAgrId = (
      await query(`SELECT id FROM agreements WHERE tenant_id = $1 AND status = 'ACTIVE' ORDER BY id DESC LIMIT 1`, [tRow.id])
    ).rows[0]?.id;
    const otherAgrId = (
      await query(`SELECT id FROM agreements WHERE owner_id = $1 AND tenant_id != $2 ORDER BY id DESC LIMIT 1`, [tRow.owner_id, tRow.id])
    ).rows[0]?.id;
    assert.ok(ownAgrId && otherAgrId, 'Seeded own & other agreements are required');

    const ownerPdf = await fetch(`${baseUrl}/agreements/${ownAgrId}/pdf`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    assert.equal(ownerPdf.status, 200);
    assert.match(ownerPdf.headers.get('content-type') || '', /application\/pdf/);
    assert.equal(Buffer.from(await ownerPdf.arrayBuffer()).slice(0, 5).toString(), '%PDF-');

    const tenantPdf = await fetch(`${baseUrl}/agreements/${ownAgrId}/pdf`, {
      headers: { Authorization: `Bearer ${tokens.tenant}` },
    });
    assert.equal(tenantPdf.status, 200);
    assert.match(tenantPdf.headers.get('content-type') || '', /application\/pdf/);
    assert.equal(Buffer.from(await tenantPdf.arrayBuffer()).slice(0, 5).toString(), '%PDF-');

    const otherPdf = await fetch(`${baseUrl}/agreements/${otherAgrId}/pdf`, {
      headers: { Authorization: `Bearer ${tokens.tenant}` },
    });
    assert.equal(otherPdf.status, 403);
  });

  it('returns 400 on GET /api/v1/agreements/:id/settlement/pdf for an active agreement', async () => {
    const tRow = (await query(`SELECT id FROM tenants WHERE user_id = $1 LIMIT 1`, [tenantUserId])).rows[0];
    const activeAgrId = (
      await query(`SELECT id FROM agreements WHERE tenant_id = $1 AND status = 'ACTIVE' ORDER BY id DESC LIMIT 1`, [tRow.id])
    ).rows[0]?.id;
    assert.ok(activeAgrId, 'Active agreement is required');

    const res = await fetch(`${baseUrl}/agreements/${activeAgrId}/settlement/pdf`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    assert.equal(res.status, 400);
  });
});

describe('8. Tenant Portal Security, Notifications & Sandbox', () => {
  it('blocks verified TENANT from overwriting verified NID via POST /api/v1/portal/upload?type=nid', async () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const form = new FormData();
    form.append('file', new Blob([tinyPng], { type: 'image/png' }), 'fake-nid.png');

    const res = await fetch(`${baseUrl}/portal/upload?type=nid`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.tenant}` },
      body: form,
    });
    const json = await res.json();
    assert.ok(res.status === 400 || res.status === 403, `Expected 400/403, got ${res.status}`);
    assert.match(json.message, /verified|locked/i);
  });

  it('excludes voided payments from GET /api/v1/portal/payments', async () => {
    const res = await fetch(`${baseUrl}/portal/payments`, {
      headers: { Authorization: `Bearer ${tokens.tenant}` },
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(json.data));
    for (const row of json.data) {
      assert.equal(row.is_void, false);
    }
  });

  it('routes tenant maintenance status update notification to /portal/service-desk (never /operations/maintenance)', async () => {
    let createdTicketId = null;
    try {
      const createRes = await fetch(`${baseUrl}/portal/maintenance`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.tenant}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: '__TEST_PORTAL_NOTIF_CHECK__ Tap check',
          description: 'Ephemeral integration test ticket for notification route check.',
          category: 'Plumbing',
          priority: 'LOW',
        }),
      });
      const createJson = await createRes.json();
      assert.equal(createRes.status, 201);
      createdTicketId = createJson.data.id;

      const updRes = await fetch(`${baseUrl}/maintenance/${createdTicketId}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokens.owner}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'IN_PROGRESS' }),
      });
      assert.equal(updRes.status, 200);

      const notifRes = await query(
        `SELECT id, title, link FROM notifications
         WHERE user_id = $1 AND title LIKE '%__TEST_PORTAL_NOTIF_CHECK__%'
         ORDER BY id DESC LIMIT 1`,
        [tenantUserId]
      );
      assert.equal(notifRes.rows.length, 1);
      assert.equal(notifRes.rows[0].link, '/portal/service-desk');
    } finally {
      if (createdTicketId) {
        await query(`DELETE FROM activity_logs WHERE entity = 'maintenance_requests' AND entity_id = $1`, [createdTicketId]);
        await query(`DELETE FROM maintenance_requests WHERE id = $1`, [createdTicketId]);
      }
      await query(`DELETE FROM notifications WHERE title LIKE '%__TEST_PORTAL_NOTIF_CHECK__%'`);
    }
  });

  it('returns photo_url, tenant_status, nid_verified, and workspace_name on /auth/me and /portal/dashboard', async () => {
    const headers = { Authorization: `Bearer ${tokens.tenant}` };

    const meRes = await fetch(`${baseUrl}/auth/me`, { headers });
    const meJson = await meRes.json();
    assert.equal(meRes.status, 200);
    assert.ok('photo_url' in meJson.data);
    assert.ok('tenant_status' in meJson.data);
    assert.ok('nid_verified' in meJson.data);
    assert.ok('workspace_name' in meJson.data);

    const dashRes = await fetch(`${baseUrl}/portal/dashboard`, { headers });
    const dashJson = await dashRes.json();
    assert.equal(dashRes.status, 200);
    assert.ok('photo_url' in dashJson.data.tenant);
    assert.ok('nid_verified' in dashJson.data.tenant);
    assert.ok('workspace_name' in dashJson.data);
  });

  it('rejects invalid BD phone number on PATCH /api/v1/portal/profile with 400', async () => {
    const res = await fetch(`${baseUrl}/portal/profile`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokens.tenant}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone: '12345' }),
    });
    assert.equal(res.status, 400);
  });
});

describe('9. Staff Profile API & Role-Aware Metrics', () => {
  it('returns 200 and role-specific stats on GET /api/v1/auth/profile for OWNER, MANAGER, and MAINTENANCE STAFF', async () => {
    const ownerRes = await fetch(`${baseUrl}/auth/profile`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const ownerJson = await ownerRes.json();
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerJson.data.role_variant, 'OWNER');
    assert.ok('photo_url' in ownerJson.data);
    assert.ok('join_code' in ownerJson.data);
    assert.ok(Array.isArray(ownerJson.data.recent_activity));
    assert.ok(
      'total_buildings' in ownerJson.data.stats &&
        'total_units' in ownerJson.data.stats &&
        'active_tenants' in ownerJson.data.stats &&
        'staff_count' in ownerJson.data.stats
    );

    const mgrRes = await fetch(`${baseUrl}/auth/profile`, {
      headers: { Authorization: `Bearer ${tokens.manager}` },
    });
    const mgrJson = await mgrRes.json();
    assert.equal(mgrRes.status, 200);
    assert.equal(mgrJson.data.role_variant, 'MANAGER');
    assert.ok('total_buildings' in mgrJson.data.stats && 'open_maintenance' in mgrJson.data.stats);
    assert.equal(mgrJson.data.join_code, null);
    assert.ok(Array.isArray(mgrJson.data.permissions));

    const maintRes = await fetch(`${baseUrl}/auth/profile`, {
      headers: { Authorization: `Bearer ${tokens.maintenance}` },
    });
    const maintJson = await maintRes.json();
    assert.equal(maintRes.status, 200);
    assert.equal(maintJson.data.role_variant, 'MAINTENANCE_STAFF');
    assert.ok(
      'open_maintenance' in maintJson.data.stats &&
        'in_progress_maintenance' in maintJson.data.stats &&
        'resolved_maintenance' in maintJson.data.stats &&
        'open_complaints' in maintJson.data.stats
    );
  });

  it('updates name/phone cleanly on PATCH /api/v1/auth/profile, restores original values, and rejects invalid BD phone', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.owner}`,
      'Content-Type': 'application/json',
    };

    const origRes = await fetch(`${baseUrl}/auth/profile`, { headers });
    const orig = (await origRes.json()).data;

    try {
      const badRes = await fetch(`${baseUrl}/auth/profile`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ phone: '12345' }),
      });
      assert.equal(badRes.status, 400);

      const updRes = await fetch(`${baseUrl}/auth/profile`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ name: 'Md Azizul Haque QA', phone: '01711223344' }),
      });
      const updJson = await updRes.json();
      assert.equal(updRes.status, 200);
      assert.equal(updJson.data.name, 'Md Azizul Haque QA');
      assert.equal(updJson.data.phone, '01711223344');
    } finally {
      await fetch(`${baseUrl}/auth/profile`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ name: orig.name, phone: orig.phone || '' }),
      });
    }
  });
});

describe('10. Security Hardening, Financial Fixes & Owner-Only Deletion Audit', () => {
  const { PassThrough } = require('node:stream');
  const { supabase } = require('../src/config/supabase');
  const authService = require('../src/modules/auth/auth.service');
  const { generateInvoicePdf, generateMoveOutSettlementPdf } = require('../src/utils/pdfGenerator');
  const { formatDhakaBillingMonth } = require('../src/utils/dateDhaka');

  const created = {
    buildingIds: [],
    floorIds: [],
    unitIds: [],
    tenantIds: [],
    familyIds: [],
    agreementIds: [],
    invoiceIds: [],
    noticeIds: [],
  };

  async function pdfToBuffer(fn, data) {
    return new Promise((resolve, reject) => {
      const stream = new PassThrough();
      const chunks = [];
      stream.on('data', (c) => chunks.push(c));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
      fn(data, stream).catch(reject);
    });
  }

  after(async () => {
    try {
      if (created.noticeIds.length > 0) {
        await query(`DELETE FROM notices WHERE id = ANY($1::bigint[])`, [created.noticeIds]);
      }
      await query(
        `DELETE FROM deletion_audit_logs WHERE summary LIKE '%__TEST_S10_%' OR entity_code = ANY($1::text[])`,
        [created.noticeIds.map((id) => formatEntityId('notice', id))]
      );
      await query(
        `DELETE FROM notifications WHERE message LIKE '%__TEST_S10_%' OR title LIKE '%__TEST_S10_%'`
      );
      if (created.agreementIds.length > 0) {
        await query(`DELETE FROM maintenance_requests WHERE unit_id = ANY($1::bigint[])`, [created.unitIds]);
        await query(`DELETE FROM payments WHERE invoice_id IN (SELECT id FROM invoices WHERE agreement_id = ANY($1::bigint[]))`, [created.agreementIds]);
        await query(`DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE agreement_id = ANY($1::bigint[]))`, [created.agreementIds]);
        await query(`DELETE FROM invoices WHERE agreement_id = ANY($1::bigint[])`, [created.agreementIds]);
        await query(`DELETE FROM deposit_transactions WHERE agreement_id = ANY($1::bigint[])`, [created.agreementIds]);
        await query(`DELETE FROM agreement_bills WHERE agreement_id = ANY($1::bigint[])`, [created.agreementIds]);
        await query(`DELETE FROM activity_logs WHERE entity = 'agreements' AND entity_id = ANY($1::bigint[])`, [created.agreementIds]);
        await query(`DELETE FROM agreements WHERE id = ANY($1::bigint[])`, [created.agreementIds]);
      }
      if (created.invoiceIds.length > 0) {
        await query(`DELETE FROM payments WHERE invoice_id = ANY($1::bigint[])`, [created.invoiceIds]);
        await query(`DELETE FROM invoice_items WHERE invoice_id = ANY($1::bigint[])`, [created.invoiceIds]);
        await query(`DELETE FROM activity_logs WHERE entity = 'invoices' AND entity_id = ANY($1::bigint[])`, [created.invoiceIds]);
        await query(`DELETE FROM invoices WHERE id = ANY($1::bigint[])`, [created.invoiceIds]);
      }
      if (created.familyIds.length > 0) {
        await query(`DELETE FROM tenant_family_members WHERE id = ANY($1::bigint[])`, [created.familyIds]);
      }
      if (created.tenantIds.length > 0) {
        await query(`DELETE FROM tenant_invitations WHERE tenant_id = ANY($1::bigint[])`, [created.tenantIds]);
        await query(`DELETE FROM tenants WHERE id = ANY($1::bigint[])`, [created.tenantIds]);
      }
      if (created.unitIds.length > 0) {
        await query(`DELETE FROM units WHERE id = ANY($1::bigint[])`, [created.unitIds]);
      }
      if (created.floorIds.length > 0) {
        await query(`DELETE FROM floors WHERE id = ANY($1::bigint[])`, [created.floorIds]);
      }
      if (created.buildingIds.length > 0) {
        await query(`DELETE FROM buildings WHERE id = ANY($1::bigint[])`, [created.buildingIds]);
      }
    } catch (cleanupErr) {
      console.error('Suite 10 cleanup error:', cleanupErr.message);
    }
  });

  it('rejects unprovisioned Supabase users on login() without auto-provisioning (C1)', async () => {
    const fakeEmail = `unprovisioned-${Date.now()}@evil.example`;
    const beforeCnt = Number((await query(`SELECT COUNT(*)::int AS cnt FROM users`)).rows[0].cnt);
    const origSignIn = supabase.auth.signInWithPassword;
    supabase.auth.signInWithPassword = async () => ({
      data: {
        user: {
          id: '00000000-0000-4000-8000-000000009999',
          email: fakeEmail,
          user_metadata: { role: 'SUPER_ADMIN', full_name: 'Escalation Attempt' },
        },
        session: { access_token: 'fake' },
      },
      error: null,
    });

    try {
      await assert.rejects(
        () => authService.login({ email: fakeEmail, password: 'Password123!' }),
        (err) => err.statusCode === 401
      );
      const afterCnt = Number((await query(`SELECT COUNT(*)::int AS cnt FROM users`)).rows[0].cnt);
      assert.equal(afterCnt, beforeCnt, 'Unprovisioned login must never insert into public.users');
    } finally {
      supabase.auth.signInWithPassword = origSignIn;
    }
  });

  it('blocks inviteTenant for privileged Owner/Manager emails with 409 (C2)', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.owner}`,
      'Content-Type': 'application/json',
    };
    const tRes = await fetch(`${baseUrl}/tenants`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        full_name: '__TEST_S10_INVITE_TARGET__',
        phone: '01799001122',
        nid_number: `9910${String(Date.now()).slice(-6)}`,
      }),
    });
    const tJson = await tRes.json();
    assert.equal(tRes.status, 201);
    const tid = tJson.data.id;
    created.tenantIds.push(tid);

    for (const protectedEmail of ['azizul@ams.com', 'manager.azizul@ams.com']) {
      const invRes = await fetch(`${baseUrl}/tenants/${tid}/invite`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: protectedEmail }),
      });
      assert.equal(invRes.status, 409, `Inviting ${protectedEmail} must return 409 Conflict`);
    }
  });

  it('blocks cross-tenant removeFamilyMember IDOR (H1)', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.owner}`,
      'Content-Type': 'application/json',
    };
    const suffix = String(Date.now()).slice(-6);
    const t1 = (await (await fetch(`${baseUrl}/tenants`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ full_name: '__TEST_S10_T1__', phone: '01788001101', nid_number: `9921${suffix}` }),
    })).json()).data;
    const t2 = (await (await fetch(`${baseUrl}/tenants`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ full_name: '__TEST_S10_T2__', phone: '01788001102', nid_number: `9922${suffix}` }),
    })).json()).data;
    created.tenantIds.push(t1.id, t2.id);

    const famRes = await fetch(`${baseUrl}/tenants/${t1.id}/family`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: '__TEST_S10_FAM__', relation: 'Brother', age: 25 }),
    });
    assert.equal(famRes.status, 201);
    const fam = (await famRes.json()).data;
    created.familyIds.push(fam.id);

    // Attempt to delete T1's family member via T2's URL
    const idorRes = await fetch(`${baseUrl}/tenants/${t2.id}/family/${fam.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(idorRes.status, 404);

    // Confirm family member still exists on T1
    const check = await query(`SELECT id FROM tenant_family_members WHERE id = $1 AND tenant_id = $2`, [fam.id, t1.id]);
    assert.equal(check.rows.length, 1);
  });

  it('waiveLateFee() succeeds cleanly without NULL status crash (H6)', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.owner}`,
      'Content-Type': 'application/json',
    };
    const bRes = await (await fetch(`${baseUrl}/buildings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: `__TEST_S10_BLD_${Date.now()}`, total_floors: 1 }),
    })).json();
    const bId = bRes.data.id;
    created.buildingIds.push(bId);

    const fRes = await (await fetch(`${baseUrl}/buildings/${bId}/floors`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ floor_no: 1, label: 'Floor 1' }),
    })).json();
    const fId = fRes.data.id;
    created.floorIds.push(fId);

    const uRes = await (await fetch(`${baseUrl}/units`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ building_id: bId, floor_id: fId, unit_no: 'S10-1', base_rent: 10000 }),
    })).json();
    const uId = uRes.data.id;
    created.unitIds.push(uId);

    const tRes = await (await fetch(`${baseUrl}/tenants`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        full_name: '__TEST_S10_MOVE_TENANT__',
        phone: '01777001122',
        nid_number: `9930${String(Date.now()).slice(-6)}`,
      }),
    })).json();
    const tId = tRes.data.id;
    created.tenantIds.push(tId);

    const agRes = await fetch(`${baseUrl}/agreements/move-in`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tenant_id: tId,
        unit_id: uId,
        start_date: '2026-01-01',
        end_date: '2027-01-01',
        monthly_rent: 10000,
        advance_months: 1,
        security_deposit: 20000,
      }),
    });
    assert.equal(agRes.status, 201);
    const agId = (await agRes.json()).data.id;
    created.agreementIds.push(agId);

    const ownerId = (await query(`SELECT id FROM users WHERE email = 'azizul@ams.com' LIMIT 1`)).rows[0].id;
    const suffix = String(Date.now()).slice(-5);

    // Insert invoice with late_fee = 500 for waiveLateFee check
    const inv1 = (await query(
      `INSERT INTO invoices (
         owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id,
         billing_month, due_date, subtotal, late_fee, late_fee_applied, total, paid_amount, status
       ) VALUES ($1, $2, $3, $4, $5, $6, '2028-01-01', '2028-01-10', 8000, 500, TRUE, 8500, 0, 'UNPAID')
       RETURNING id`,
      [ownerId, `INV-S10A-${suffix}`, agId, tId, uId, bId]
    )).rows[0];
    created.invoiceIds.push(inv1.id);

    const waiveRes = await fetch(`${baseUrl}/invoices/${inv1.id}/waive-late-fee`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: 'Suite 10 waiver test' }),
    });
    const waiveJson = await waiveRes.json();
    assert.equal(waiveRes.status, 200);
    assert.equal(Number(waiveJson.data.late_fee), 0);
    assert.equal(Number(waiveJson.data.total), 8000);
    assert.equal(waiveJson.data.status, 'UNPAID');

    // Second invoice for multi-invoice Move-Out settlement (total dues: 8000 + 15000 = 23000; adv: 10000, sec: 20000)
    const inv2 = (await query(
      `INSERT INTO invoices (
         owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id,
         billing_month, due_date, subtotal, late_fee, total, paid_amount, status
       ) VALUES ($1, $2, $3, $4, $5, $6, '2028-02-01', '2028-02-10', 15000, 0, 15000, 0, 'UNPAID')
       RETURNING id`,
      [ownerId, `INV-S10B-${suffix}`, agId, tId, uId, bId]
    )).rows[0];
    created.invoiceIds.push(inv2.id);

    // Execute Move-Out Settlement with BOTH Advance Rent (10000) + Security Deposit (20000)
    const moRes = await fetch(`${baseUrl}/agreements/${agId}/move-out`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        move_out_date: '2028-02-20',
        termination_reason: '__TEST_S10_MOVEOUT__',
        damages: [],
        create_make_ready: false,
      }),
    });
    const moJson = await moRes.json();
    assert.equal(moRes.status, 200, JSON.stringify(moJson));
    assert.equal(Number(moJson.data.summary.total_refund_to_tenant), 7000);

    const invCheck = await query(
      `SELECT id, paid_amount, status FROM invoices WHERE id = ANY($1::bigint[]) ORDER BY billing_month ASC`,
      [[inv1.id, inv2.id]]
    );
    assert.equal(Number(invCheck.rows[0].paid_amount), 8000);
    assert.equal(invCheck.rows[0].status, 'PAID');
    assert.equal(Number(invCheck.rows[1].paid_amount), 15000);
    assert.equal(invCheck.rows[1].status, 'PAID');

    const payCheck = await query(
      `SELECT method, amount, receipt_no FROM payments WHERE invoice_id = ANY($1::bigint[]) ORDER BY id ASC`,
      [[inv1.id, inv2.id]]
    );
    const methods = payCheck.rows.map((r) => r.method);
    assert.ok(methods.includes('ADVANCE_ADJUST'), 'Must record ADVANCE_ADJUST');
    assert.ok(methods.includes('SECURITY_ADJUST'), 'Must record SECURITY_ADJUST');
    for (const p of payCheck.rows) {
      assert.ok(p.receipt_no.startsWith('REC-'), `Receipt ${p.receipt_no} must start with REC-`);
      assert.ok(p.receipt_no.length <= 30, `Receipt ${p.receipt_no} must be <= 30 chars`);
    }
  });

  it('pay-mock rejects CANCELLED invoices cleanly', async () => {
    const tRow = (await query(`SELECT id, owner_id FROM tenants WHERE user_id = $1 LIMIT 1`, [tenantUserId])).rows[0];
    const agRow = (await query(`SELECT id, unit_id FROM agreements WHERE tenant_id = $1 AND status = 'ACTIVE' LIMIT 1`, [tRow.id])).rows[0];
    const bRow = (await query(`SELECT building_id FROM units WHERE id = $1 LIMIT 1`, [agRow.unit_id])).rows[0];

    const cancelInv = (await query(
      `INSERT INTO invoices (
         owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id,
         billing_month, due_date, subtotal, late_fee, total, paid_amount, status, cancelled_reason
       ) VALUES ($1, $2, $3, $4, $5, $6, '2035-01-01', '2035-01-10', 1000, 0, 1000, 0, 'CANCELLED', 'Suite 10 test')
       RETURNING id`,
      [tRow.owner_id, `INV-S10C-${String(Date.now()).slice(-5)}`, agRow.id, tRow.id, agRow.unit_id, bRow.building_id]
    )).rows[0];
    created.invoiceIds.push(cancelInv.id);

    const res = await fetch(`${baseUrl}/portal/pay-mock`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.tenant}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        invoice_id: cancelInv.id,
        amount: 1000,
        gateway: 'BKASH',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('PDF generator formats billing month cleanly in Asia/Dhaka and sanitizes currency/minus glyphs', async () => {
    const dateObj = new Date('2026-03-01T00:00:00.000Z');
    assert.equal(formatDhakaBillingMonth(dateObj, 'short'), 'Mar 2026');
    assert.equal(formatDhakaBillingMonth(new Date('2026-11-30T18:00:00.000Z'), 'short'), 'Dec 2026');

    const invBuf = await pdfToBuffer(generateInvoicePdf, {
      workspace_name: 'HomeBase QA',
      building_name: 'Subash Villa',
      invoice_no: 'INV-202603-0001',
      status: 'UNPAID',
      tenant_id: 1,
      tenant_name: 'Tanvir Ahmed',
      unit_id: 1,
      unit_no: 'A-101',
      agreement_id: 1,
      billing_month: dateObj,
      issue_date: '2026-03-01',
      due_date: '2026-03-10',
      subtotal: 12000,
      late_fee: 0,
      discount: 0,
      total: 12000,
      paid_amount: 0,
      items: [
        { item_type: 'RENT', description: 'Monthly Rent', quantity: 1, unit_price: 10000, amount: 10000 },
        { item_type: 'BILL', description: 'Electricity: 160 units @ ৳ 12.5', quantity: 160, unit_price: 12.5, amount: 2000 },
      ],
    });
    assert.equal(invBuf.subarray(0, 5).toString('utf8'), '%PDF-');

    const setBuf = await pdfToBuffer(generateMoveOutSettlementPdf, {
      workspace_name: 'HomeBase QA',
      building_name: 'Subash Villa',
      agreement_id: 1,
      unit_id: 1,
      unit_no: 'A-101',
      tenant_id: 1,
      tenant_name: 'Tanvir Ahmed',
      move_out_date: '2026-12-30',
      security_deposit_held: 20000,
      advance_rent_balance: 10000,
      unpaid_invoices_deducted: 5000,
      damages_claimed: 2000,
      net_refund_to_tenant: 23000,
      balance_due_from_tenant: 0,
    });
    assert.equal(setBuf.subarray(0, 5).toString('utf8'), '%PDF-');
  });

  it('captures MANAGER deletion in deletion_audit_logs, notifies OWNER only, and enforces OWNER-only access', async () => {
    const createRes = await fetch(`${baseUrl}/notices`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.manager}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: '__TEST_S10_AUDIT_NOTICE__',
        body: 'Temporary notice for Suite 10 deletion audit test.',
      }),
    });
    assert.equal(createRes.status, 201);
    const noticeId = (await createRes.json()).data.id;
    created.noticeIds.push(noticeId);

    const delRes = await fetch(`${baseUrl}/notices/${noticeId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokens.manager}` },
    });
    assert.equal(delRes.status, 200);

    // MANAGER, MAINTENANCE STAFF, and TENANT must get 403
    for (const roleName of ['manager', 'maintenance', 'tenant']) {
      const deniedRes = await fetch(`${baseUrl}/activity-logs/deletions`, {
        headers: { Authorization: `Bearer ${tokens[roleName]}` },
      });
      assert.equal(deniedRes.status, 403, `${roleName} must receive 403 on GET /activity-logs/deletions`);
    }

    // OWNER gets 200 with snapshot + summary
    const ownerRes = await fetch(`${baseUrl}/activity-logs/deletions?staff_only=true&limit=20`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const ownerJson = await ownerRes.json();
    assert.equal(ownerRes.status, 200);
    assert.ok(ownerJson.summary && typeof ownerJson.summary.total_deletions === 'number');

    const auditEntry = ownerJson.data.find(
      (r) => r.entity_type === 'notice' && Number(r.entity_id) === Number(noticeId)
    );
    assert.ok(auditEntry, 'Deleted notice must appear in deletion_audit_logs');
    assert.equal(auditEntry.action_type, 'DELETE');
    assert.equal(auditEntry.actor_role, 'MANAGER');
    assert.equal(auditEntry.snapshot?.title, '__TEST_S10_AUDIT_NOTICE__');

    // Verify Owner-only alert notification created
    const ownerId = (await query(`SELECT id FROM users WHERE email = 'azizul@ams.com' LIMIT 1`)).rows[0].id;
    const notifRes = await query(
      `SELECT id, user_id, link FROM notifications WHERE user_id = $1 AND link = '/activity-logs?tab=deletions' AND message LIKE '%__TEST_S10_AUDIT_NOTICE__%'`,
      [ownerId]
    );
    assert.equal(notifRes.rows.length, 1, 'Owner-only deletion alert notification must be created');
  });
});

describe('11. Live SaaS Plans, Public Setup Leads & Super Admin Control Plane', () => {
  const createdInquiryIds = [];
  const createdPaymentIds = [];
  let originalPlanBackup = null;
  let originalOwnerLicenseBackup = null;

  after(async () => {
    if (createdPaymentIds.length > 0) {
      await query(`DELETE FROM maintenance_payments WHERE id = ANY($1::bigint[])`, [createdPaymentIds]);
    }
    if (originalOwnerLicenseBackup) {
      await query(
        `UPDATE owner_licenses
         SET expires_at = $1, billing_cycle = $2, status = $3, updated_at = NOW()
         WHERE owner_id = $4`,
        [
          originalOwnerLicenseBackup.expires_at,
          originalOwnerLicenseBackup.billing_cycle,
          originalOwnerLicenseBackup.status,
          originalOwnerLicenseBackup.owner_id,
        ]
      );
    }
    if (createdInquiryIds.length > 0) {
      await query(`DELETE FROM setup_inquiries WHERE id = ANY($1::bigint[])`, [createdInquiryIds]);
    }
    if (originalPlanBackup) {
      await query(
        `UPDATE pricing_plans
         SET yearly_fee = $1, badge_text = $2, updated_at = NOW()
         WHERE id = $3`,
        [originalPlanBackup.yearly_fee, originalPlanBackup.badge_text, originalPlanBackup.id]
      );
    }
  });

  it('serves 3 active pricing plans with half_yearly_fee and yearly_fee on GET /api/v1/public/plans', async () => {
    const res = await fetch(`${baseUrl}/public/plans`);
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.success, true);
    assert.ok(Array.isArray(json.data) && json.data.length >= 3);
    const slugs = json.data.map((p) => p.slug);
    assert.ok(slugs.includes('starter') && slugs.includes('growth') && slugs.includes('enterprise'));
    const starter = json.data.find((p) => p.slug === 'starter');
    assert.equal(typeof starter.half_yearly_fee, 'number');
    assert.equal(typeof starter.yearly_fee, 'number');
    assert.equal(starter.monthly_fee, undefined);
  });

  it('persists a Landing Page setup lead via POST /api/v1/public/setup-inquiries (201)', async () => {
    const res = await fetch(`${baseUrl}/public/setup-inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: '__TEST_S11_LEAD__',
        phone: '01711223344',
        building_name: 'S11 Tower',
        city: 'Dhaka',
        estimated_units: '24 units',
        plan_slug: 'growth',
        billing_cycle: 'YEARLY',
      }),
    });
    const json = await res.json();
    assert.equal(res.status, 201);
    assert.ok(json.data?.id);
    assert.ok(String(json.data.inquiry_code).startsWith('INQ-'));
    assert.equal(json.data.status, 'PENDING');
    createdInquiryIds.push(json.data.id);
  });

  it('blocks non-SuperAdmin roles (OWNER, MANAGER, TENANT) from /super-admin/plans and /super-admin/inquiries with 403', async () => {
    for (const roleName of ['owner', 'manager', 'tenant']) {
      const headers = { Authorization: `Bearer ${tokens[roleName]}` };
      const pRes = await fetch(`${baseUrl}/super-admin/plans`, { headers });
      assert.equal(pRes.status, 403, `${roleName} must get 403 on /super-admin/plans`);
      const iRes = await fetch(`${baseUrl}/super-admin/inquiries`, { headers });
      assert.equal(iRes.status, 403, `${roleName} must get 403 on /super-admin/inquiries`);
    }
  });

  it('allows SUPER_ADMIN to list/update inquiries and update a plan cleanly', async () => {
    const headers = {
      Authorization: `Bearer ${tokens.superAdmin}`,
      'Content-Type': 'application/json',
    };

    const inqListRes = await fetch(`${baseUrl}/super-admin/inquiries`, { headers });
    const inqListJson = await inqListRes.json();
    assert.equal(inqListRes.status, 200);
    const createdLead = inqListJson.data.find((i) => i.full_name === '__TEST_S11_LEAD__');
    assert.ok(createdLead, 'Created lead must appear in SUPER_ADMIN inquiries list');

    const updInqRes = await fetch(`${baseUrl}/super-admin/inquiries/${createdLead.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'CONTACTED', notes: 'Called lead for demo' }),
    });
    const updInqJson = await updInqRes.json();
    assert.equal(updInqRes.status, 200);
    assert.equal(updInqJson.data.status, 'CONTACTED');

    const plansRes = await fetch(`${baseUrl}/super-admin/plans`, { headers });
    const plansJson = await plansRes.json();
    assert.equal(plansRes.status, 200);
    const starter = plansJson.data.find((p) => p.slug === 'starter');
    assert.ok(starter);
    originalPlanBackup = {
      id: starter.id,
      yearly_fee: starter.yearly_fee,
      badge_text: starter.badge_text,
    };

    const updPlanRes = await fetch(`${baseUrl}/super-admin/plans/${starter.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ yearly_fee: 10500, badge_text: 'Up to 20 units QA' }),
    });
    const updPlanJson = await updPlanRes.json();
    assert.equal(updPlanRes.status, 200);
    assert.equal(Number(updPlanJson.data.yearly_fee), 10500);
  });

  it('rejects legacy MONTHLY billing cycle on POST /api/v1/license/renew with 400', async () => {
    const res = await fetch(`${baseUrl}/license/renew`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.owner}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        billing_cycle: 'MONTHLY',
        amount: 1000,
        payment_method: 'BKASH',
        trx_id: 'TRX-LEGACY-MONTHLY',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('accepts HALF_YEARLY renewal and extends expires_at by 6 months on SUPER_ADMIN approval', async () => {
    const meRes = await fetch(`${baseUrl}/license/me`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const meJson = await meRes.json();
    assert.equal(meRes.status, 200);
    const lic = meJson.data.license;
    originalOwnerLicenseBackup = {
      owner_id: lic.owner_id,
      expires_at: lic.expires_at,
      billing_cycle: lic.billing_cycle,
      status: lic.status,
    };

    const renewRes = await fetch(`${baseUrl}/license/renew`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.owner}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        billing_cycle: 'HALF_YEARLY',
        amount: 5500,
        payment_method: 'BKASH',
        trx_id: `TRX-HY-${Date.now()}`,
        sender_phone: '01711223344',
      }),
    });
    const renewJson = await renewRes.json();
    assert.equal(renewRes.status, 201);
    const paymentId = renewJson.data?.id;
    assert.ok(paymentId);
    createdPaymentIds.push(paymentId);

    const approveRes = await fetch(`${baseUrl}/super-admin/payments/${paymentId}/review`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokens.superAdmin}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'APPROVE', admin_note: 'Half-yearly QA approval' }),
    });
    const approveJson = await approveRes.json();
    assert.equal(approveRes.status, 200);
    assert.equal(approveJson.data.license.billing_cycle, 'HALF_YEARLY');

    const prevDate = new Date(`${String(lic.expires_at).slice(0, 10)}T00:00:00Z`);
    const todayDhaka = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) + 'T00:00:00Z');
    const baseDate = prevDate > todayDhaka ? prevDate : todayDhaka;
    const expectedDate = new Date(baseDate);
    expectedDate.setUTCMonth(expectedDate.getUTCMonth() + 6);
    const actualExpires = new Date(approveJson.data.license.expires_at).toLocaleDateString('en-CA', {
      timeZone: 'Asia/Dhaka',
    });
    assert.equal(actualExpires, expectedDate.toISOString().slice(0, 10));
  });

  it('serves safe public workspace branding on GET /api/v1/public/workspace/:code and 404 for unknown codes', async () => {
    const okRes = await fetch(`${baseUrl}/public/workspace/hb-azizul`);
    const okJson = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okJson.success, true);
    assert.equal(okJson.data.join_code, 'HB-AZIZUL');
    assert.ok(okJson.data.workspace_name);
    assert.equal(okJson.data.owner_id, undefined);
    assert.equal(okJson.data.maintenance_fee, undefined);
    assert.equal(okJson.data.setup_fee_paid, undefined);
    assert.equal(okJson.data.email, undefined);
    assert.equal(okJson.data.phone, undefined);

    const badRes = await fetch(`${baseUrl}/public/workspace/HB-NONEXISTENT-999`);
    assert.equal(badRes.status, 404);
  });
});

describe('12. Path-Based Multi-Tenant Workspace URL Slugs (/w/:slug)', () => {
  let originalWorkspaceName = null;

  after(async () => {
    if (originalWorkspaceName) {
      await query(
        `UPDATE owner_licenses SET workspace_name = $1, updated_at = NOW() WHERE join_code = 'HB-AZIZUL'`,
        [originalWorkspaceName]
      );
    }
  });

  it('normalizes workspace names to clean slugs and appends -2 on collision', async () => {
    const {
      slugifyWorkspaceName,
      generateUniqueWorkspaceSlug,
      isReservedWorkspaceSlug,
    } = require('../src/utils/slugifyWorkspace');

    assert.equal(slugifyWorkspaceName("Md Azizul Haque's Workspace"), 'md-azizul-haques-workspace');
    assert.equal(slugifyWorkspaceName('Subash Villa! #1'), 'subash-villa-1');
    assert.equal(isReservedWorkspaceSlug('admin'), true);
    assert.equal(isReservedWorkspaceSlug('login'), true);
    assert.equal(isReservedWorkspaceSlug('register'), true);

    const uniqueSlug = await generateUniqueWorkspaceSlug(
      query,
      "Md Azizul Haque's Workspace"
    );
    assert.ok(uniqueSlug.startsWith('md-azizul-haques-workspace-'));
  });

  it('rejects reserved workspace_slugs on POST /api/v1/super-admin/owners with 400', async () => {
    const res = await fetch(`${baseUrl}/super-admin/owners`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.superAdmin}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Reserved Slug Test',
        email: `reserved.slug.${Date.now()}@homebase.local`,
        password: 'Password123!',
        workspace_name: 'Admin Tower',
        workspace_slug: 'admin',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('resolves GET /api/v1/public/workspace/:slug with safe fields and 404 for unknown slug', async () => {
    const res = await fetch(`${baseUrl}/public/workspace/md-azizul-haques-workspace`);
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.data.workspace_slug, 'md-azizul-haques-workspace');
    assert.equal(json.data.join_code, 'HB-AZIZUL');
    assert.ok(json.data.workspace_name);
    assert.equal(json.data.owner_id, undefined);
    assert.equal(json.data.email, undefined);

    const bad = await fetch(`${baseUrl}/public/workspace/non-existent-building-xyz`);
    assert.equal(bad.status, 404);
  });

  it('resolves tenant portal buildings by workspace_slug and keeps workspace_slug immutable on rename', async () => {
    const bRes = await fetch(
      `${baseUrl}/portal/available-buildings?join_code=md-azizul-haques-workspace`,
      {
        headers: { Authorization: `Bearer ${tokens.tenant}` },
      }
    );
    const bJson = await bRes.json();
    assert.equal(bRes.status, 200);
    assert.equal(bJson.data.join_code, 'HB-AZIZUL');

    const meRes = await fetch(`${baseUrl}/license/me`, {
      headers: { Authorization: `Bearer ${tokens.owner}` },
    });
    const meJson = await meRes.json();
    originalWorkspaceName = meJson.data.license.workspace_name;
    const originalSlug = meJson.data.license.workspace_slug;

    const patchRes = await fetch(`${baseUrl}/license/branding`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokens.owner}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        workspace_name: 'Subash Villa QA Rename',
        logo_url: meJson.data.license.logo_url || '',
      }),
    });
    const patchJson = await patchRes.json();
    assert.equal(patchRes.status, 200);
    assert.equal(patchJson.data.workspace_slug, originalSlug);
  });
});
