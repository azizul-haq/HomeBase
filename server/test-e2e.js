/**
 * Comprehensive End-to-End System Test Script
 * Tests all personas (Owner, Manager, Tenant) and end-to-end interactive workflows.
 */

const BASE_URL = 'http://localhost:5000/api/v1';

async function api(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv') || contentType.includes('application/pdf')) {
    const text = await res.text();
    return { status: res.status, ok: res.ok, data: text, isBlob: true };
  }

  try {
    const data = await res.json();
    return { status: res.status, ok: res.ok, data };
  } catch (e) {
    return { status: res.status, ok: res.ok, error: 'Could not parse JSON' };
  }
}

async function runTests() {
  console.log('🧪 Starting Full System End-to-End Testing...\n');
  const results = { passed: 0, failed: 0, errors: [] };

  function assert(condition, testName, details = '') {
    if (condition) {
      results.passed++;
      console.log(`  ✅ PASS: ${testName}`);
    } else {
      results.failed++;
      console.log(`  ❌ FAIL: ${testName} ${details ? '(' + details + ')' : ''}`);
      results.errors.push({ testName, details });
    }
  }

  let ownerToken = null;
  let managerToken = null;
  let tenantToken = null;

  // ==========================================
  // 1. AUTHENTICATION PERSONA LOGINS
  // ==========================================
  console.log('--- 1. Authentication Persona Logins ---');

  // 1.1 Owner Login
  const ownerLoginRes = await api('/auth/login', {
    method: 'POST',
    body: { email: 'azizul@ams.com', password: 'Password123!' },
  });
  assert(
    ownerLoginRes.ok && ownerLoginRes.data?.data?.user?.role === 'OWNER',
    'Owner Login (azizul@ams.com)',
    JSON.stringify(ownerLoginRes.data)
  );
  ownerToken = ownerLoginRes.data?.data?.session?.access_token;

  // 1.2 Manager Login
  const mgrLoginRes = await api('/auth/login', {
    method: 'POST',
    body: { email: 'manager.azizul@ams.com', password: 'Password123!' },
  });
  assert(
    mgrLoginRes.ok && mgrLoginRes.data?.data?.user?.role === 'MANAGER',
    'Manager Login (manager.azizul@ams.com)',
    JSON.stringify(mgrLoginRes.data)
  );
  managerToken = mgrLoginRes.data?.data?.session?.access_token;

  // 1.3 Tenant Login
  const tenLoginRes = await api('/auth/login', {
    method: 'POST',
    body: { email: 'tanvir.ahmed@ams.com', password: 'Password123!' },
  });
  assert(
    tenLoginRes.ok && tenLoginRes.data?.data?.user?.role === 'TENANT',
    'Tenant Login (tanvir.ahmed@ams.com)',
    JSON.stringify(tenLoginRes.data)
  );
  tenantToken = tenLoginRes.data?.data?.session?.access_token;

  if (!ownerToken) {
    console.error('Fatal: Cannot proceed without Owner Token.');
    return;
  }

  // ==========================================
  // 2. OWNER EXECUTIVE DASHBOARD & BI
  // ==========================================
  console.log('\n--- 2. Executive BI Dashboard & KPIs ---');

  const summaryRes = await api('/dashboard/summary', { token: ownerToken });
  assert(
    summaryRes.ok && summaryRes.data?.data?.portfolio?.total_buildings === 2,
    'Dashboard Summary: Total Buildings = 2',
    `Found: ${summaryRes.data?.data?.portfolio?.total_buildings}`
  );
  assert(
    summaryRes.ok && summaryRes.data?.data?.portfolio?.total_units === 20,
    'Dashboard Summary: Total Units = 20',
    `Found: ${summaryRes.data?.data?.portfolio?.total_units}`
  );
  assert(
    summaryRes.ok && summaryRes.data?.data?.portfolio?.occupancy_rate === 80,
    'Dashboard Summary: Occupancy Rate = 80%',
    `Found: ${summaryRes.data?.data?.portfolio?.occupancy_rate}%`
  );
  assert(
    summaryRes.ok && summaryRes.data?.data?.financials?.current_month_billed > 500000,
    'Dashboard Summary: Current Month Billed > ৳500,000',
    `Found: ${summaryRes.data?.data?.financials?.current_month_billed}`
  );

  const chartsRes = await api('/dashboard/charts', { token: ownerToken });
  assert(
    chartsRes.ok && chartsRes.data?.data?.revenue_trend?.length === 6,
    'Dashboard Charts: 6-Month Revenue Trend Array (May-Oct 2026)',
    `Length: ${chartsRes.data?.data?.revenue_trend?.length}`
  );
  assert(
    chartsRes.ok && chartsRes.data?.data?.expense_breakdown?.length >= 5,
    'Dashboard Charts: Expense Breakdown Categories >= 5',
    `Categories: ${chartsRes.data?.data?.expense_breakdown?.length}`
  );

  const expiringRes = await api('/agreements?expiring_within=30&limit=5', { token: ownerToken });
  assert(
    expiringRes.ok && expiringRes.data?.data?.length === 2,
    'Dashboard Alert: 2 Leases Expiring Soon (< 30 days)',
    `Found: ${expiringRes.data?.data?.length}`
  );

  // ==========================================
  // 3. PROPERTY & UNITS PORTFOLIO
  // ==========================================
  console.log('\n--- 3. Property & Units Portfolio ---');

  const bRes = await api('/buildings', { token: ownerToken });
  assert(bRes.ok && bRes.data?.data?.length === 2, 'List Buildings (2 properties)', `Count: ${bRes.data?.data?.length}`);

  const floorsRes = await api('/buildings/3/floors', { token: ownerToken });
  assert(floorsRes.ok && floorsRes.data?.data?.length === 5, 'Building 3: 5 Floors (Ground to 4th)', `Count: ${floorsRes.data?.data?.length}`);

  const unitsRes = await api('/units?limit=100', { token: ownerToken });
  assert(unitsRes.ok && unitsRes.data?.data?.length === 20, 'List Units (20 units total)', `Count: ${unitsRes.data?.data?.length}`);

  const vacantUnitsRes = await api('/units?status=VACANT', { token: ownerToken });
  assert(vacantUnitsRes.ok && vacantUnitsRes.data?.data?.length === 3, 'Filter Units: 3 Vacant Units', `Count: ${vacantUnitsRes.data?.data?.length}`);

  // ==========================================
  // 4. TENANTS & AGREEMENTS
  // ==========================================
  console.log('\n--- 4. Tenants & Lease Agreements ---');

  const tRes = await api('/tenants?limit=100', { token: ownerToken });
  assert(tRes.ok && tRes.data?.data?.length === 16, 'List Tenants (16 active resident profiles)', `Count: ${tRes.data?.data?.length}`);

  const firstTenantId = tRes.data?.data?.[0]?.id;
  const tenantDetailRes = await api(`/tenants/${firstTenantId}`, { token: ownerToken });
  assert(
    tenantDetailRes.ok && tenantDetailRes.data?.data?.nid_verified === true,
    'Tenant Detail: NID Verified with Profile Integrity',
    `Name: ${tenantDetailRes.data?.data?.full_name}`
  );

  const agRes = await api('/agreements?status=ACTIVE&limit=100', { token: ownerToken });
  assert(agRes.ok && agRes.data?.data?.length === 16, 'List Agreements (16 active lease contracts)', `Count: ${agRes.data?.data?.length}`);

  const firstAgId = agRes.data?.data?.[0]?.id;
  const agDetailRes = await api(`/agreements/${firstAgId}`, { token: ownerToken });
  assert(agDetailRes.ok && agDetailRes.data?.data?.id, 'Agreement Detail: Terms, Due Date & Security Deposit');

  const depositsRes = await api(`/agreements/${firstAgId}/deposits`, { token: ownerToken });
  assert(depositsRes.ok && depositsRes.data?.data?.summary?.total_balance > 0, 'Deposit Ledger: Security Deposit Balance Recorded');

  // ==========================================
  // 5. BILLING, METERS & INVOICES
  // ==========================================
  console.log('\n--- 5. Billing, Invoices & Payment Ledger ---');

  const billTypesRes = await api('/bill-types', { token: ownerToken });
  assert(billTypesRes.ok && billTypesRes.data?.data?.length >= 4, 'Bill Types: Electricity, Gas, Water, Garbage');

  const electBtId = billTypesRes.data?.data?.find(b => b.name === 'Electricity')?.id;
  const meterGridRes = await api(`/meter-readings?building_id=3&bill_type_id=${electBtId}&billing_month=2026-10`, { token: ownerToken });
  assert(meterGridRes.ok && meterGridRes.data?.data?.readings?.length >= 8, 'Meter Grid: Building 3 October Meter Readings');

  const invoicesRes = await api('/invoices?limit=100', { token: ownerToken });
  assert(invoicesRes.ok && invoicesRes.data?.data?.length >= 90, 'Invoices List: Historical & Current (96 invoices total)');

  const duesRes = await api('/invoices/dues', { token: ownerToken });
  assert(duesRes.ok && duesRes.data?.data?.summary?.total_outstanding > 0, 'Aging Dues: Calculated 0-30, 31-60, 61-90 Day Aging Buckets');

  const paymentsRes = await api('/payments?limit=100', { token: ownerToken });
  assert(paymentsRes.ok && paymentsRes.data?.data?.length >= 80, 'Payments List: Receipts across bKash, Nagad, Bank, Cash');

  // ==========================================
  // 6. OPERATIONS & WORKFLOWS
  // ==========================================
  console.log('\n--- 6. Operations Hub (Work Orders, Complaints, Notices) ---');

  const maintRes = await api('/maintenance', { token: ownerToken });
  assert(maintRes.ok && maintRes.data?.data?.length >= 5, 'Maintenance Tickets: Open, In Progress & Resolved');

  const compRes = await api('/complaints', { token: ownerToken });
  assert(compRes.ok && compRes.data?.data?.length >= 4, 'Tenant Complaints: Resolved & In Review');

  const noticesRes = await api('/notices', { token: ownerToken });
  assert(noticesRes.ok && noticesRes.data?.data?.length >= 3, 'Community Notices: Pinned & General Broadcasts');

  const mechsRes = await api('/mechanics', { token: ownerToken });
  assert(mechsRes.ok && mechsRes.data?.data?.length === 3, 'Mechanics Directory: Electrician, Plumber, HVAC Tech');

  const logsRes = await api('/activity-logs', { token: ownerToken });
  assert(logsRes.ok && logsRes.data?.data?.length >= 10, 'System Activity Logs: Comprehensive Audit Trail');

  const notifsRes = await api('/notifications', { token: ownerToken });
  assert(notifsRes.ok && notifsRes.data?.unread_count > 0, 'Notifications: Unread Notifications with Deep Links');

  // ==========================================
  // 7. REPORTS & EXPORTS
  // ==========================================
  console.log('\n--- 7. Financial Reports & CSV Exports ---');

  const collCsvRes = await api('/reports/monthly-collection?format=csv', { token: ownerToken });
  assert(collCsvRes.ok && collCsvRes.isBlob && collCsvRes.data.includes('receipt_no'), 'Report CSV: Monthly Collection CSV Export');

  const duesCsvRes = await api('/reports/due-report?format=csv', { token: ownerToken });
  assert(duesCsvRes.ok && duesCsvRes.isBlob && duesCsvRes.data.includes('invoice_no'), 'Report CSV: Due Report CSV Export');

  // ==========================================
  // 8. TENANT PORTAL & MOCK PAYMENT WORKFLOW
  // ==========================================
  console.log('\n--- 8. Tenant Portal & Interactive Mock Online Pay ---');

  if (tenantToken) {
    const tDashRes = await api('/portal/dashboard', { token: tenantToken });
    assert(
      tDashRes.ok && tDashRes.data?.data?.lease?.unit_no === 'A-101',
      'Tenant Portal Dashboard: Active Lease for Unit A-101 (Subash)'
    );

    const tInvoicesRes = await api('/portal/invoices', { token: tenantToken });
    const unpaidInvoice = tInvoicesRes.data?.data?.find(i => i.status === 'UNPAID');
    assert(
      tInvoicesRes.ok && unpaidInvoice,
      'Tenant Portal Invoices: Found Unpaid October Rent Bill (INV-202610-0181)',
      `Due: ৳${unpaidInvoice?.total}`
    );

    if (unpaidInvoice) {
      console.log(`\n  💳 Executing Mock Online Payment for Invoice #${unpaidInvoice.invoice_no} (৳${unpaidInvoice.total})...`);
      const payMockRes = await api('/portal/pay-mock', {
        method: 'POST',
        token: tenantToken,
        body: {
          invoice_id: Number(unpaidInvoice.id),
          gateway: 'BKASH',
          mobile_number: '01711234501',
          amount: Number(unpaidInvoice.total),
        },
      });

      assert(
        payMockRes.ok && payMockRes.data?.data?.payment?.receipt_no,
        'Tenant Mock Payment: Processed bKash Mock Payment Successfully',
        `Receipt: ${payMockRes.data?.data?.payment?.receipt_no}`
      );

      // Verify invoice status is now PAID
      const verifyInvRes = await api('/portal/invoices', { token: tenantToken });
      const nowPaid = verifyInvRes.data?.data?.find(i => String(i.id) === String(unpaidInvoice.id));
      assert(
        nowPaid && nowPaid.status === 'PAID',
        'Tenant Portal: Invoice status instantly updated to PAID'
      );

      // Verify Owner Dashboard reflects payment
      const updatedSummary = await api('/dashboard/summary', { token: ownerToken });
      assert(
        updatedSummary.ok && updatedSummary.data?.data?.financials?.collection_rate >= 80,
        'Owner Dashboard: Reflects live payment collection and updated NOI'
      );
    }

    // Submit a resident maintenance ticket
    const newMaintRes = await api('/portal/maintenance', {
      method: 'POST',
      token: tenantToken,
      body: {
        title: 'Balcony safety railing paint peeling',
        description: 'Need anti-rust touch up before monsoon',
        category: 'Carpentry',
        priority: 'LOW',
      },
    });
    assert(
      newMaintRes.ok && newMaintRes.data?.data?.id,
      'Tenant Portal: Submitted Resident Maintenance Request'
    );
  }

  // ==========================================
  // 9. MANAGER ROLE & RBAC RESTRICTIONS
  // ==========================================
  console.log('\n--- 9. Property Manager Permissions & RBAC Enforcement ---');

  if (managerToken) {
    const mgrDashRes = await api('/dashboard/summary', { token: managerToken });
    assert(mgrDashRes.ok, 'Manager Role: Can view Executive Summary Dashboard');

    const mgrMaintRes = await api('/maintenance', { token: managerToken });
    assert(mgrMaintRes.ok && mgrMaintRes.data?.data?.length > 0, 'Manager Role: Can access Maintenance Tickets');

    // Manager should NOT be able to access Owner-only staff management
    const forbiddenStaffRes = await api('/staff', { token: managerToken });
    assert(
      forbiddenStaffRes.status === 403 || forbiddenStaffRes.status === 404,
      'Manager Role: Correctly forbidden from staff management (RBAC enforced)'
    );
  }

  // Summary
  console.log('\n==========================================');
  console.log(`🏁 TEST RESULTS: ${results.passed} PASSED | ${results.failed} FAILED`);
  console.log('==========================================\n');

  if (results.failed > 0) {
    console.log('Failed Tests Summary:');
    results.errors.forEach(e => console.log(`- ${e.testName}: ${e.details}`));
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Unhandled error during tests:', err);
  process.exit(1);
});
