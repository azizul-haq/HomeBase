const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const { pool, query } = require('../src/config/db');
const unitsService = require('../src/modules/units/units.service');

let server;
let baseUrl;
let ownerToken;
let ownerId;
let authHeaders;
let meteredBillType = null;

// Pre-test baseline counts for azizul@ams.com
let baselineCounts = null;

// Tracked ephemeral fixture IDs for guaranteed cleanup
const fixtures = {
  buildingId: null,
  floorId: null,
  unitId: null,
  tenant1Id: null,
  tenant2Id: null,
  agreementId: null,
  capOwnerId: null,
  capBuildingId: null,
  testStartedAt: null,
};

// Shared state across sequential lifecycle suites
let month1InvoiceId = null;
let month1Total = 0;
let remainingAdvanceAfterM1 = 0;
let olderInvoiceId = null; // 2028-07
let newerInvoiceId = null; // 2028-08
let olderPaymentId = null;
let newerPaymentId = null;

async function getOwnerCounts(targetOwnerId) {
  const [b, u, t, a] = await Promise.all([
    query(`SELECT COUNT(*)::int AS cnt FROM buildings WHERE owner_id = $1`, [targetOwnerId]),
    query(
      `SELECT COUNT(*)::int AS cnt
       FROM units un
       JOIN buildings b ON b.id = un.building_id
       WHERE b.owner_id = $1`,
      [targetOwnerId]
    ),
    query(`SELECT COUNT(*)::int AS cnt FROM tenants WHERE owner_id = $1`, [targetOwnerId]),
    query(`SELECT COUNT(*)::int AS cnt FROM agreements WHERE owner_id = $1`, [targetOwnerId]),
  ]);
  return {
    buildings: b.rows[0].cnt,
    units: u.rows[0].cnt,
    tenants: t.rows[0].cnt,
    agreements: a.rows[0].cnt,
  };
}

async function apiJson(path, { method = 'GET', body, headers = authHeaders } = {}) {
  const opts = { method, headers: { ...headers } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, opts);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (_) {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

async function cleanupTestFixtures() {
  // Collect all building IDs created by this suite (tracked + safety tag fallback)
  const bRes = await query(
    `SELECT id FROM buildings WHERE name LIKE '__TEST_FIN_%'`
  );
  const buildingIds = [...new Set([
    ...(fixtures.buildingId ? [Number(fixtures.buildingId)] : []),
    ...(fixtures.capBuildingId ? [Number(fixtures.capBuildingId)] : []),
    ...bRes.rows.map((r) => Number(r.id)),
  ])];

  // Collect all tenant IDs created by this suite
  const tRes = await query(
    `SELECT id FROM tenants WHERE full_name LIKE '__TEST_FIN_%'`
  );
  const tenantIds = [...new Set([
    ...(fixtures.tenant1Id ? [Number(fixtures.tenant1Id)] : []),
    ...(fixtures.tenant2Id ? [Number(fixtures.tenant2Id)] : []),
    ...tRes.rows.map((r) => Number(r.id)),
  ])];

  // Collect units belonging to test buildings
  let unitIds = fixtures.unitId ? [Number(fixtures.unitId)] : [];
  if (buildingIds.length > 0) {
    const uRes = await query(`SELECT id FROM units WHERE building_id = ANY($1::bigint[])`, [buildingIds]);
    unitIds = [...new Set([...unitIds, ...uRes.rows.map((r) => Number(r.id))])];
  }

  // Collect agreements belonging to test units/tenants
  let agreementIds = fixtures.agreementId ? [Number(fixtures.agreementId)] : [];
  if (unitIds.length > 0 || tenantIds.length > 0) {
    const agRes = await query(
      `SELECT id FROM agreements
       WHERE ($1::bigint[] <> '{}' AND unit_id = ANY($1::bigint[]))
          OR ($2::bigint[] <> '{}' AND tenant_id = ANY($2::bigint[]))`,
      [unitIds, tenantIds]
    );
    agreementIds = [...new Set([...agreementIds, ...agRes.rows.map((r) => Number(r.id))])];
  }

  // Collect invoices belonging to test agreements/buildings/tenants
  let invoiceIds = [];
  if (agreementIds.length > 0 || buildingIds.length > 0 || tenantIds.length > 0) {
    const invRes = await query(
      `SELECT id FROM invoices
       WHERE ($1::bigint[] <> '{}' AND agreement_id = ANY($1::bigint[]))
          OR ($2::bigint[] <> '{}' AND building_id = ANY($2::bigint[]))
          OR ($3::bigint[] <> '{}' AND tenant_id = ANY($3::bigint[]))`,
      [agreementIds, buildingIds, tenantIds]
    );
    invoiceIds = invRes.rows.map((r) => Number(r.id));
  }

  // Collect payments belonging to test invoices/tenants
  let paymentIds = [];
  if (invoiceIds.length > 0 || tenantIds.length > 0) {
    const pRes = await query(
      `SELECT id FROM payments
       WHERE ($1::bigint[] <> '{}' AND invoice_id = ANY($1::bigint[]))
          OR ($2::bigint[] <> '{}' AND tenant_id = ANY($2::bigint[]))`,
      [invoiceIds, tenantIds]
    );
    paymentIds = pRes.rows.map((r) => Number(r.id));
  }

  // Delete in strict FK-safe child -> parent order
  if (paymentIds.length > 0) {
    await query(`DELETE FROM activity_logs WHERE entity = 'payments' AND entity_id = ANY($1::bigint[])`, [paymentIds]);
    await query(`DELETE FROM activity_logs WHERE action = 'FIFO_PAYMENT_COLLECTED' AND entity = 'payments' AND entity_id = ANY($1::bigint[])`, [tenantIds.length ? tenantIds : [-1]]);
  }
  if (agreementIds.length > 0) {
    await query(`DELETE FROM activity_logs WHERE entity = 'agreements' AND entity_id = ANY($1::bigint[])`, [agreementIds]);
    await query(
      `DELETE FROM activity_logs
       WHERE entity = 'deposit_transactions'
         AND details->>'agreement_id' = ANY($1::text[])`,
      [agreementIds.map(String)]
    );
  }
  if (unitIds.length > 0) {
    await query(`DELETE FROM activity_logs WHERE entity = 'meter_readings' AND details->>'unit_id' = ANY($1::text[])`, [unitIds.map(String)]);
    await query(`DELETE FROM activity_logs WHERE action = 'METER_READINGS_BATCH_SAVE' AND entity = 'meter_readings' AND created_at >= COALESCE($1::timestamptz, NOW())`, [fixtures.testStartedAt]);
    await query(`DELETE FROM notifications WHERE title LIKE '%T-901%' OR message LIKE '%T-901%' OR message LIKE '%__TEST_FIN_%'`);
  }

  if (agreementIds.length > 0 || invoiceIds.length > 0) {
    await query(
      `DELETE FROM deposit_transactions
       WHERE ($1::bigint[] <> '{}' AND agreement_id = ANY($1::bigint[]))
          OR ($2::bigint[] <> '{}' AND invoice_id = ANY($2::bigint[]))`,
      [agreementIds, invoiceIds]
    );
  }

  if (paymentIds.length > 0) {
    await query(`DELETE FROM payments WHERE id = ANY($1::bigint[])`, [paymentIds]);
  }
  if (invoiceIds.length > 0) {
    await query(`DELETE FROM invoice_items WHERE invoice_id = ANY($1::bigint[])`, [invoiceIds]);
    await query(`DELETE FROM invoices WHERE id = ANY($1::bigint[])`, [invoiceIds]);
  }
  if (unitIds.length > 0) {
    await query(`DELETE FROM meter_readings WHERE unit_id = ANY($1::bigint[])`, [unitIds]);
    await query(`DELETE FROM maintenance_requests WHERE unit_id = ANY($1::bigint[])`, [unitIds]);
  }
  if (buildingIds.length > 0) {
    await query(`DELETE FROM maintenance_requests WHERE building_id = ANY($1::bigint[])`, [buildingIds]);
  }
  if (agreementIds.length > 0) {
    await query(`DELETE FROM agreement_bills WHERE agreement_id = ANY($1::bigint[])`, [agreementIds]);
    await query(`DELETE FROM agreements WHERE id = ANY($1::bigint[])`, [agreementIds]);
  }
  if (tenantIds.length > 0) {
    await query(`DELETE FROM tenants WHERE id = ANY($1::bigint[])`, [tenantIds]);
  }
  if (unitIds.length > 0) {
    await query(`DELETE FROM units WHERE id = ANY($1::bigint[])`, [unitIds]);
  }
  if (buildingIds.length > 0) {
    await query(`DELETE FROM floors WHERE building_id = ANY($1::bigint[])`, [buildingIds]);
    await query(`DELETE FROM buildings WHERE id = ANY($1::bigint[])`, [buildingIds]);
  }

  // Delete isolated cap-test owner(s) last
  const capOwnerRows = await query(`SELECT id FROM users WHERE email LIKE '__test_fin_cap_%@homebase.local'`);
  const capOwnerIds = [...new Set([
    ...(fixtures.capOwnerId ? [Number(fixtures.capOwnerId)] : []),
    ...capOwnerRows.rows.map((r) => Number(r.id)),
  ])];
  if (capOwnerIds.length > 0) {
    await query(`DELETE FROM owner_licenses WHERE owner_id = ANY($1::bigint[])`, [capOwnerIds]);
    await query(`DELETE FROM users WHERE id = ANY($1::bigint[])`, [capOwnerIds]);
  }
}

before(async () => {
  fixtures.testStartedAt = new Date().toISOString();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  const loginRes = await apiJson('/auth/login', {
    method: 'POST',
    headers: {},
    body: { email: 'azizul@ams.com', password: 'Password123!' },
  });
  assert.equal(loginRes.status, 200, 'Owner login should succeed');
  ownerToken = loginRes.json.data.session.access_token;
  ownerId = loginRes.json.data.user.owner_id;
  authHeaders = { Authorization: `Bearer ${ownerToken}` };

  // Record exact live-demo baseline before any mutations
  baselineCounts = await getOwnerCounts(ownerId);

  // Locate an active METERED bill type for Azizul
  const btRes = await apiJson('/bill-types');
  assert.equal(btRes.status, 200);
  meteredBillType = (btRes.json.data || []).find(
    (bt) => bt.calc === 'METERED' && bt.is_active !== false
  );
  assert.ok(meteredBillType, 'Seeded active METERED bill type is required');
});

after(async () => {
  try {
    await cleanupTestFixtures();
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  }
});

describe('1. Double-Booking & Constraint Enforcement', () => {
  it('creates isolated test building, floor, vacant unit T-901, and two verified tenants', async () => {
    const bRes = await apiJson('/buildings', {
      method: 'POST',
      body: { name: '__TEST_FIN_BLD__', address: 'Test Lane, Dhaka', total_floors: 10 },
    });
    assert.equal(bRes.status, 201, `Building create failed: ${JSON.stringify(bRes.json)}`);
    fixtures.buildingId = bRes.json.data.id;

    const fRes = await apiJson(`/buildings/${fixtures.buildingId}/floors`, {
      method: 'POST',
      body: { floor_no: 9, label: 'Floor 9' },
    });
    assert.equal(fRes.status, 201, `Floor create failed: ${JSON.stringify(fRes.json)}`);
    fixtures.floorId = fRes.json.data.id;

    const uRes = await apiJson('/units', {
      method: 'POST',
      body: {
        building_id: fixtures.buildingId,
        floor_id: fixtures.floorId,
        unit_no: 'T-901',
        bedrooms: 2,
        bathrooms: 2,
        base_rent: 20000,
        status: 'VACANT',
      },
    });
    assert.equal(uRes.status, 201, `Unit create failed: ${JSON.stringify(uRes.json)}`);
    fixtures.unitId = uRes.json.data.id;

    const stamp = String(Date.now()).slice(-7);
    const t1Res = await apiJson('/tenants', {
      method: 'POST',
      body: {
        full_name: '__TEST_FIN_TENANT_1__',
        phone: '01799000101',
        email: `test.fin1.${stamp}@homebase.local`,
        nid_number: `990001${stamp}`,
      },
    });
    assert.equal(t1Res.status, 201, `Tenant 1 create failed: ${JSON.stringify(t1Res.json)}`);
    fixtures.tenant1Id = t1Res.json.data.id;

    const v1Res = await apiJson(`/tenants/${fixtures.tenant1Id}/nid-verify`, {
      method: 'PATCH',
      body: { verified: true },
    });
    assert.equal(v1Res.status, 200);

    const t2Res = await apiJson('/tenants', {
      method: 'POST',
      body: {
        full_name: '__TEST_FIN_TENANT_2__',
        phone: '01799000102',
        email: `test.fin2.${stamp}@homebase.local`,
        nid_number: `990002${stamp}`,
      },
    });
    assert.equal(t2Res.status, 201, `Tenant 2 create failed: ${JSON.stringify(t2Res.json)}`);
    fixtures.tenant2Id = t2Res.json.data.id;

    const v2Res = await apiJson(`/tenants/${fixtures.tenant2Id}/nid-verify`, {
      method: 'PATCH',
      body: { verified: true },
    });
    assert.equal(v2Res.status, 200);
  });

  it('executes mid-month move-in, flips unit OCCUPIED, and records security + advance deposits', async () => {
    const moveInRes = await apiJson('/agreements/move-in', {
      method: 'POST',
      body: {
        unit_id: fixtures.unitId,
        tenant_id: fixtures.tenant1Id,
        start_date: '2028-06-16',
        end_date: '2029-06-15',
        monthly_rent: 20000,
        service_charge: 0,
        due_day: 10,
        advance_months: 1,
        security_deposit: 40000,
        bills: [{ bill_type_id: meteredBillType.id, override_amount: 10 }],
      },
    });
    assert.equal(moveInRes.status, 201, `Move-in failed: ${JSON.stringify(moveInRes.json)}`);
    fixtures.agreementId = moveInRes.json.data.id;

    const unitRes = await apiJson(`/units/${fixtures.unitId}`);
    assert.equal(unitRes.status, 200);
    assert.equal(unitRes.json.data.status, 'OCCUPIED');

    const depRes = await apiJson(`/agreements/${fixtures.agreementId}/deposits`);
    assert.equal(depRes.status, 200);
    assert.equal(Number(depRes.json.data.summary.security_deposit.balance), 40000);
    assert.equal(Number(depRes.json.data.summary.advance_rent.balance), 20000);
  });

  it('rejects a second concurrent/active move-in on the same occupied unit with 409', async () => {
    const dupRes = await apiJson('/agreements/move-in', {
      method: 'POST',
      body: {
        unit_id: fixtures.unitId,
        tenant_id: fixtures.tenant2Id,
        start_date: '2028-06-20',
        end_date: '2029-06-19',
        monthly_rent: 21000,
        security_deposit: 40000,
      },
    });
    assert.ok([400, 409].includes(dupRes.status), `Expected 400/409, got ${dupRes.status}`);
    assert.equal(dupRes.status, 409);
  });
});

describe('2. Meter Validation, Mid-Month Pro-Rata Billing & Idempotency', () => {
  it('rejects invalid meter reading where current_reading < previous_reading with 400', async () => {
    const badRes = await apiJson('/meter-readings', {
      method: 'POST',
      body: {
        bill_type_id: meteredBillType.id,
        billing_month: '2028-06',
        readings: [
          { unit_id: fixtures.unitId, previous_reading: 100, current_reading: 90 },
        ],
      },
    });
    assert.equal(badRes.status, 400);
  });

  it('saves valid meter reading (100 -> 250) and computes units_consumed = 150', async () => {
    const okRes = await apiJson('/meter-readings', {
      method: 'POST',
      body: {
        bill_type_id: meteredBillType.id,
        billing_month: '2028-06',
        readings: [
          { unit_id: fixtures.unitId, previous_reading: 100, current_reading: 250 },
        ],
      },
    });
    assert.equal(okRes.status, 200, `Meter save failed: ${JSON.stringify(okRes.json)}`);
    assert.equal(okRes.json.data.count, 1);
    assert.equal(Number(okRes.json.data.readings[0].units_consumed), 150);
  });

  it('generates mid-month pro-rata invoice with metered utility and advance auto-adjustment', async () => {
    const genRes = await apiJson('/invoices/generate', {
      method: 'POST',
      body: {
        billing_month: '2028-06',
        building_id: fixtures.buildingId,
        auto_adjust_advance: true,
      },
    });
    assert.equal(genRes.status, 201, `Generate failed: ${JSON.stringify(genRes.json)}`);
    assert.equal(genRes.json.data.generated_count, 1);
    month1InvoiceId = genRes.json.data.invoices[0].id;

    const invRes = await apiJson(`/invoices/${month1InvoiceId}`);
    assert.equal(invRes.status, 200);
    const inv = invRes.json.data;

    // June has 30 days; start_date June 16 => activeDays = 15 => pro-rata rent = 10000
    const rentItem = inv.items.find((it) => it.item_type === 'RENT');
    assert.ok(rentItem, 'RENT line item required');
    assert.ok(Number(rentItem.amount) < 20000, 'Pro-rata rent must be less than full month rent');
    assert.equal(Number(rentItem.amount), 10000, 'June 16-30 should be 15/30 * 20000 = 10000');

    // Metered utility item: 150 * 10 + fixed_service_charge
    const fixedFee = Number(meteredBillType.fixed_service_charge || 0);
    const expectedUtility = 150 * 10 + fixedFee;
    const billItem = inv.items.find((it) => it.item_type === 'BILL' && Number(it.bill_type_id) === Number(meteredBillType.id));
    assert.ok(billItem, 'Metered utility line item required');
    assert.equal(Number(billItem.quantity), 150);
    assert.equal(Number(billItem.amount), expectedUtility);

    month1Total = 10000 + expectedUtility;
    assert.equal(Number(inv.total), month1Total);
    assert.equal(Number(inv.paid_amount), month1Total, 'Advance rent should auto-pay full Month 1 invoice');
    assert.equal(inv.status, 'PAID');

    remainingAdvanceAfterM1 = 20000 - month1Total;
    const depRes = await apiJson(`/agreements/${fixtures.agreementId}/deposits`);
    assert.equal(Number(depRes.json.data.summary.advance_rent.balance), remainingAdvanceAfterM1);
  });

  it('guarantees idempotency on repeated invoice generation for the exact same month', async () => {
    const gen2Res = await apiJson('/invoices/generate', {
      method: 'POST',
      body: {
        billing_month: '2028-06',
        building_id: fixtures.buildingId,
        auto_adjust_advance: true,
      },
    });
    assert.equal(gen2Res.status, 201);
    assert.equal(gen2Res.json.data.generated_count, 0);
    assert.equal(gen2Res.json.data.skipped_count, 1);

    const cntRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM invoices WHERE agreement_id = $1 AND billing_month = '2028-06-01'`,
      [fixtures.agreementId]
    );
    assert.equal(cntRes.rows[0].cnt, 1, 'Zero duplicate invoices allowed');
  });
});

describe('3. Multi-Invoice FIFO Payment Collection & Receipt PDF', () => {
  it('generates two consecutive unpaid invoices (2028-07 and 2028-08)', async () => {
    const m2Res = await apiJson('/invoices/generate', {
      method: 'POST',
      body: { billing_month: '2028-07', building_id: fixtures.buildingId, auto_adjust_advance: false },
    });
    assert.equal(m2Res.status, 201);
    assert.equal(m2Res.json.data.generated_count, 1);
    olderInvoiceId = m2Res.json.data.invoices[0].id;

    const m3Res = await apiJson('/invoices/generate', {
      method: 'POST',
      body: { billing_month: '2028-08', building_id: fixtures.buildingId, auto_adjust_advance: false },
    });
    assert.equal(m3Res.status, 201);
    assert.equal(m3Res.json.data.generated_count, 1);
    newerInvoiceId = m3Res.json.data.invoices[0].id;

    const oldInv = (await apiJson(`/invoices/${olderInvoiceId}`)).json.data;
    const newInv = (await apiJson(`/invoices/${newerInvoiceId}`)).json.data;
    assert.equal(oldInv.status, 'UNPAID');
    assert.equal(newInv.status, 'UNPAID');
    assert.equal(Number(oldInv.total), 20000);
    assert.equal(Number(newInv.total), 20000);
  });

  it('allocates FIFO payment (25000) oldest-first and returns valid Receipt PDF', async () => {
    const fifoRes = await apiJson('/payments/collect', {
      method: 'POST',
      body: {
        tenant_id: fixtures.tenant1Id,
        amount: 25000,
        method: 'BKASH',
        reference_no: 'BKA-TEST-FIFO-01',
        paid_on: '2028-08-05',
      },
    });
    assert.ok([200, 201].includes(fifoRes.status), `FIFO collect failed: ${JSON.stringify(fifoRes.json)}`);
    assert.equal(fifoRes.status, 200);
    const allocs = fifoRes.json.data.allocations;
    assert.equal(allocs.length, 2);

    olderPaymentId = allocs.find((a) => Number(a.invoice_id) === Number(olderInvoiceId))?.payment_id;
    newerPaymentId = allocs.find((a) => Number(a.invoice_id) === Number(newerInvoiceId))?.payment_id;
    assert.ok(olderPaymentId && newerPaymentId);

    const oldInv = (await apiJson(`/invoices/${olderInvoiceId}`)).json.data;
    const newInv = (await apiJson(`/invoices/${newerInvoiceId}`)).json.data;
    assert.equal(oldInv.status, 'PAID');
    assert.equal(Number(oldInv.due_amount), 0);
    assert.equal(newInv.status, 'PARTIAL');
    assert.equal(Number(newInv.paid_amount), 5000);
    assert.equal(Number(newInv.due_amount), 15000);

    const pdfRes = await fetch(`${baseUrl}/payments/${olderPaymentId}/receipt/pdf`, {
      headers: authHeaders,
    });
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers.get('content-type') || '', /application\/pdf/);
    const buf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(buf.slice(0, 5).toString(), '%PDF-');
  });
});

describe('4. Immutable Payment Void & Balance Rollback', () => {
  it('voids payment immutably (keeps record with is_void=true) and rolls back invoice to UNPAID', async () => {
    const voidRes = await apiJson(`/payments/${olderPaymentId}/void`, {
      method: 'PATCH',
      body: { void_reason: 'Duplicate bKash entry test' },
    });
    assert.equal(voidRes.status, 200, `Void failed: ${JSON.stringify(voidRes.json)}`);

    const payRes = await apiJson(`/payments/${olderPaymentId}`);
    assert.equal(payRes.status, 200, 'Voided payment must remain queryable (never deleted)');
    assert.equal(payRes.json.data.is_void, true);
    assert.equal(payRes.json.data.void_reason, 'Duplicate bKash entry test');

    const oldInv = (await apiJson(`/invoices/${olderInvoiceId}`)).json.data;
    assert.equal(Number(oldInv.paid_amount), 0);
    assert.equal(oldInv.status, 'UNPAID');
  });

  it('rejects voiding an already-voided payment a second time (no double rollback)', async () => {
    const dupVoid = await apiJson(`/payments/${olderPaymentId}/void`, {
      method: 'PATCH',
      body: { void_reason: 'Second void attempt' },
    });
    assert.ok([400, 409].includes(dupVoid.status));
    assert.equal(dupVoid.status, 400);
  });

  it('rejects direct overpayment beyond remaining due balance with 400', async () => {
    // newerInvoiceId has remaining due 15000
    const overRes = await apiJson('/payments', {
      method: 'POST',
      body: {
        invoice_id: newerInvoiceId,
        amount: 16000,
        method: 'CASH',
        paid_on: '2028-08-10',
      },
    });
    assert.equal(overRes.status, 400);
  });
});

describe('5. Atomic Move-Out Settlement, Make-Ready Ticket & Live Settlement PDF', () => {
  it('executes atomic move-out settlement with damage deduction, make-ready ticket & exact math', async () => {
    const damageAmount = 3500;
    const expectedDues = 20000 + 15000; // olderInvoice (UNPAID 20000) + newerInvoice (PARTIAL 15000 due)
    const expectedRefund = 40000 + remainingAdvanceAfterM1 - expectedDues - damageAmount;

    const moRes = await apiJson(`/agreements/${fixtures.agreementId}/move-out`, {
      method: 'POST',
      body: {
        move_out_date: '2028-08-25',
        termination_reason: 'End of test lease',
        damages: [{ description: 'Wall repainting & lock replacement', amount: damageAmount }],
        create_make_ready: true,
      },
    });
    assert.equal(moRes.status, 200, `Move-out failed: ${JSON.stringify(moRes.json)}`);

    const summary = moRes.json.data.summary;
    assert.equal(Number(summary.initial_security), 40000);
    assert.equal(Number(summary.initial_advance), remainingAdvanceAfterM1);
    assert.equal(Number(summary.initial_dues), expectedDues);
    assert.equal(Number(summary.damages_claimed), damageAmount);
    assert.equal(Number(summary.total_refund_to_tenant), expectedRefund);
    assert.equal(Number(summary.total_payable_by_tenant), 0);

    // Agreement is TERMINATED
    const agRes = await apiJson(`/agreements/${fixtures.agreementId}`);
    assert.equal(agRes.status, 200);
    assert.equal(agRes.json.data.status, 'TERMINATED');

    // Unit flipped to MAINTENANCE (not VACANT)
    const uRes = await apiJson(`/units/${fixtures.unitId}`);
    assert.equal(uRes.status, 200);
    assert.equal(uRes.json.data.status, 'MAINTENANCE');

    // Make-Ready maintenance ticket exists
    const ticket = moRes.json.data.make_ready_ticket;
    assert.ok(ticket && ticket.id, 'Make-Ready ticket must be created');
    assert.equal(ticket.category, 'Make Ready');
    assert.equal(Number(ticket.unit_id), Number(fixtures.unitId));
  });

  it('generates live Move-Out Settlement PDF (%PDF-) for the TERMINATED agreement', async () => {
    const pdfRes = await fetch(`${baseUrl}/agreements/${fixtures.agreementId}/settlement/pdf`, {
      headers: authHeaders,
    });
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers.get('content-type') || '', /application\/pdf/);
    const buf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(buf.slice(0, 5).toString(), '%PDF-');
    assert.ok(buf.length > 1000, 'Settlement PDF should have substantial content');
  });
});

describe('6. SaaS max_units License Cap Enforcement & Teardown Integrity', () => {
  it('blocks single and bulk unit creation when owner reaches max_units cap', async () => {
    const stamp = Date.now();
    const userRes = await query(
      `INSERT INTO users (name, email, role, is_active)
       VALUES ('__TEST_FIN_CAP_OWNER__', $1, 'OWNER', TRUE)
       RETURNING id`,
      [`__test_fin_cap_${stamp}@homebase.local`]
    );
    fixtures.capOwnerId = userRes.rows[0].id;

    try {
      await query(
        `INSERT INTO owner_licenses (owner_id, workspace_name, billing_cycle, status, expires_at, grace_days, max_units)
         VALUES ($1, '__TEST_FIN_CAP_WS__', 'YEARLY', 'ACTIVE', (CURRENT_DATE + INTERVAL '1 year')::date, 7, 1)`,
        [fixtures.capOwnerId]
      );

      const bRes = await query(
        `INSERT INTO buildings (owner_id, name, total_floors, is_active)
         VALUES ($1, '__TEST_FIN_CAP_BLD__', 2, TRUE)
         RETURNING id`,
        [fixtures.capOwnerId]
      );
      fixtures.capBuildingId = bRes.rows[0].id;

      const fRes = await query(
        `INSERT INTO floors (building_id, floor_no, label) VALUES ($1, 1, 'Floor 1') RETURNING id`,
        [fixtures.capBuildingId]
      );
      const capFloorId = fRes.rows[0].id;

      // 1st unit succeeds (1/1)
      const u1 = await unitsService.createUnit(fixtures.capOwnerId, {
        building_id: fixtures.capBuildingId,
        floor_id: capFloorId,
        unit_no: 'CAP-1',
        base_rent: 15000,
      });
      assert.ok(u1 && u1.id);

      // 2nd single unit fails with 403 Unit limit reached
      await assert.rejects(
        () =>
          unitsService.createUnit(fixtures.capOwnerId, {
            building_id: fixtures.capBuildingId,
            floor_id: capFloorId,
            unit_no: 'CAP-2',
            base_rent: 15000,
          }),
        (err) => err.statusCode === 403 && /Unit limit reached/i.test(err.message)
      );

      // Bulk create fails with 403 Unit limit reached
      await assert.rejects(
        () =>
          unitsService.bulkCreateUnits(fixtures.capOwnerId, {
            building_id: fixtures.capBuildingId,
            start_floor: 2,
            total_floors: 1,
            units_per_floor: 2,
            naming_pattern: 'letter',
            base_rent: 15000,
          }),
        (err) => err.statusCode === 403 && /Unit limit reached/i.test(err.message)
      );
    } finally {
      if (fixtures.capBuildingId) {
        await query(`DELETE FROM units WHERE building_id = $1`, [fixtures.capBuildingId]);
        await query(`DELETE FROM floors WHERE building_id = $1`, [fixtures.capBuildingId]);
        await query(`DELETE FROM buildings WHERE id = $1`, [fixtures.capBuildingId]);
        fixtures.capBuildingId = null;
      }
      if (fixtures.capOwnerId) {
        await query(`DELETE FROM owner_licenses WHERE owner_id = $1`, [fixtures.capOwnerId]);
        await query(`DELETE FROM users WHERE id = $1`, [fixtures.capOwnerId]);
        fixtures.capOwnerId = null;
      }
    }
  });

  it('cleans up all ephemeral fixtures and leaves live demo counts 100% unchanged', async () => {
    await cleanupTestFixtures();

    const leftoverBuildings = await query(`SELECT COUNT(*)::int AS cnt FROM buildings WHERE name LIKE '__TEST_FIN_%'`);
    const leftoverTenants = await query(`SELECT COUNT(*)::int AS cnt FROM tenants WHERE full_name LIKE '__TEST_FIN_%'`);
    const leftoverUsers = await query(`SELECT COUNT(*)::int AS cnt FROM users WHERE email LIKE '__test_fin_cap_%'`);
    assert.equal(leftoverBuildings.rows[0].cnt, 0);
    assert.equal(leftoverTenants.rows[0].cnt, 0);
    assert.equal(leftoverUsers.rows[0].cnt, 0);

    const afterCounts = await getOwnerCounts(ownerId);
    assert.deepEqual(afterCounts, baselineCounts, 'Live demo counts for azizul@ams.com must be 100% unchanged');
  });
});
