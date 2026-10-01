const { query } = require('./src/config/db');
const reportsService = require('./src/modules/reports/reports.service');
const portalService = require('./src/modules/portal/portal.service');

async function runAP20Tests() {
  console.log('🧪 Starting AP-20 (Portal, Analytics & Final Polish) Verification Test...\n');

  try {
    // 1. Get an existing owner and building
    const bRes = await query(`SELECT id, owner_id FROM buildings LIMIT 1`);
    if (!bRes.rows.length) throw new Error('No buildings found in database.');
    const buildingId = bRes.rows[0].id;
    const ownerId = bRes.rows[0].owner_id;
    console.log(`[1] Workspace Context: Owner ${ownerId}, Building ${buildingId}`);

    // 2. Test Executive BI Dashboard KPIs
    console.log('\n[2] Testing Owner BI Dashboard KPIs...');
    const kpis = await reportsService.getSummary(ownerId);
    console.log('✅ Dashboard Portfolio KPIs:', kpis.portfolio);
    console.log('✅ Dashboard Financial KPIs:', kpis.financials);

    if (kpis.portfolio.total_buildings < 1) {
      throw new Error('Expected at least 1 building in portfolio summary');
    }

    // 3. Test Charts Data Aggregation
    console.log('\n[3] Testing BI Charts Aggregations...');
    const charts = await reportsService.getCharts(ownerId);
    console.log(`✅ Revenue 6-Month Trend Points: ${charts.revenue_trend.length}`);
    console.log(`✅ Occupancy by Building Count: ${charts.occupancy_by_building.length}`);
    console.log(`✅ Expense Categories Count: ${charts.expense_breakdown.length}`);

    // 4. Test Reports & CSV Generator
    console.log('\n[4] Testing Accounting Reports & CSV Export Stream...');
    const collectionReport = await reportsService.getMonthlyCollection(ownerId, { format: 'csv' });
    if (!collectionReport.isCsv || !collectionReport.data.includes('receipt_no')) {
      throw new Error('Monthly collection CSV export did not generate valid CSV content');
    }
    console.log(`✅ Collection CSV generated (${collectionReport.filename})`);

    const dueReport = await reportsService.getDueReport(ownerId, { format: 'csv' });
    if (!dueReport.isCsv || !dueReport.data.includes('invoice_no')) {
      throw new Error('Due report CSV export did not generate valid CSV content');
    }
    console.log(`✅ Due Report CSV generated (${dueReport.filename})`);

    const pnlReport = await reportsService.getProfitLoss(ownerId, {});
    console.log('✅ Profit & Loss Summary:', pnlReport);

    // 5. Test Tenant Self-Service Portal & Mock Payment Gateway
    console.log('\n[5] Testing Tenant Self-Service Portal & Mock Online Payment...');
    // Create a temporary tenant user
    const tempEmail = `tenant.ap20.${Date.now()}@test.com`;
    const uRes = await query(
      `INSERT INTO users (name, email, role, is_active, owner_id)
       VALUES ('AP20 Portal Tenant', $1, 'TENANT', TRUE, $2)
       RETURNING id, name`,
      [tempEmail, ownerId]
    );
    const tenantUserId = uRes.rows[0].id;

    // Create linked tenant
    const tRes = await query(
      `INSERT INTO tenants (owner_id, user_id, full_name, phone, nid_number, status)
       VALUES ($1, $2, 'AP20 Portal Tenant', '01711998877', $3, 'ACTIVE')
       RETURNING id, full_name`,
      [ownerId, tenantUserId, `${Date.now().toString().slice(-10)}`]
    );
    const tenantId = tRes.rows[0].id;

    // Create a unit and agreement for this tenant
    const fRes = await query(`SELECT id FROM floors WHERE building_id = $1 LIMIT 1`, [buildingId]);
    const floorId = fRes.rows[0].id;
    const testUnitNo = `T-AP20-${Date.now().toString().slice(-4)}`;
    const unitRes = await query(
      `INSERT INTO units (floor_id, building_id, unit_no, base_rent, status)
       VALUES ($1, $2, $3, 25000, 'OCCUPIED')
       RETURNING id`,
      [floorId, buildingId, testUnitNo]
    );
    const unitId = unitRes.rows[0].id;

    const agRes = await query(
      `INSERT INTO agreements (
         owner_id, tenant_id, unit_id, start_date, end_date, monthly_rent, due_day, status
       ) VALUES ($1, $2, $3, CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year', 25000, 10, 'ACTIVE')
       RETURNING id`,
      [ownerId, tenantId, unitId]
    );
    const agreementId = agRes.rows[0].id;

    // Create an unpaid invoice
    const invRes = await query(
      `INSERT INTO invoices (
         owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id, billing_month, due_date, subtotal, total, paid_amount, status
       ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_DATE, CURRENT_DATE + INTERVAL '5 days', 25000, 25000, 0, 'UNPAID')
       RETURNING id, invoice_no, total`,
      [ownerId, `INV-TEST-${Date.now().toString().slice(-6)}`, agreementId, tenantId, unitId, buildingId]
    );
    const testInvoice = invRes.rows[0];
    console.log(`✅ Provisioned test portal invoice ${testInvoice.invoice_no} (৳${testInvoice.total})`);

    // Verify Tenant Dashboard query
    const tenantDashboard = await portalService.getDashboard(tenantUserId);
    console.log('✅ Tenant Portal Dashboard Data Retrieved:');
    console.log(`   Tenant Name: ${tenantDashboard.tenant.full_name}`);
    console.log(`   Assigned Unit: ${tenantDashboard.lease.unit_no}`);
    console.log(`   Total Outstanding: ৳${tenantDashboard.financials.total_outstanding_dues}`);

    if (Number(tenantDashboard.financials.total_outstanding_dues) !== 25000) {
      throw new Error(`Expected dues 25000, got ${tenantDashboard.financials.total_outstanding_dues}`);
    }

    // Process Mock Online Payment (Pay ৳15,000 via BKASH)
    console.log('\n[6] Processing Mock Online Gateway Payment...');
    const payResult = await portalService.payMock(tenantUserId, {
      invoice_id: testInvoice.id,
      amount: 15000,
      gateway: 'BKASH',
      reference_no: 'TRX-BKASH-778899',
    });

    console.log(`✅ Online Payment Complete:
       Receipt: ${payResult.receipt_no}
       Status: ${payResult.invoice_status}
       Paid: ৳${payResult.paid_amount}
       Remaining Due: ৳${payResult.remaining_due}`);

    if (payResult.invoice_status !== 'PARTIAL' || Number(payResult.remaining_due) !== 10000) {
      throw new Error('Mock payment calculation mismatch');
    }

    // Tenant Ticket & Complaint Submissions
    const mTicket = await portalService.submitMaintenance(tenantUserId, {
      title: 'AC cooling issue in bedroom',
      description: 'The master bedroom AC is not cooling properly.',
      category: 'HVAC',
      priority: 'MEDIUM',
    });
    console.log(`✅ Tenant self-service maintenance ticket #${mTicket.id} submitted.`);

    const comp = await portalService.submitComplaint(tenantUserId, {
      subject: 'Late night loud music on 3rd floor',
      description: 'Neighbors playing loud sound system past midnight.',
    });
    console.log(`✅ Tenant self-service complaint #${comp.id} submitted.`);

    // Clean up test data
    await query(`DELETE FROM activity_logs WHERE user_id = $1`, [tenantUserId]);
    await query(`DELETE FROM notifications WHERE user_id = $1`, [tenantUserId]);
    await query(`DELETE FROM payments WHERE invoice_id = $1`, [testInvoice.id]);
    await query(`DELETE FROM invoices WHERE id = $1`, [testInvoice.id]);
    await query(`DELETE FROM maintenance_requests WHERE id = $1`, [mTicket.id]);
    await query(`DELETE FROM complaints WHERE id = $1`, [comp.id]);
    await query(`DELETE FROM agreements WHERE id = $1`, [agreementId]);
    await query(`DELETE FROM units WHERE id = $1`, [unitId]);
    await query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);
    await query(`DELETE FROM users WHERE id = $1`, [tenantUserId]);

    console.log('\n🎉 ALL AP-20 VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runAP20Tests();
