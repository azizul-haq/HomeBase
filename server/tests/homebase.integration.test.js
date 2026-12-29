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
