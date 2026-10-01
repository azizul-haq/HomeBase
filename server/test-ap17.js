const { query } = require('./src/config/db');
const agreementsService = require('./src/modules/agreements/agreements.service');
const notificationsService = require('./src/modules/notifications/notifications.service');

async function runAP17Tests() {
  console.log('🧪 Starting AP-17 (Lease Expiry & Renewal Workflow) Verification Test...\n');

  try {
    // 1. Get an existing building and its owner
    const bRes = await query(`SELECT id, owner_id FROM buildings LIMIT 1`);
    if (!bRes.rows.length) {
      throw new Error('No buildings found in database.');
    }
    const buildingId = bRes.rows[0].id;
    const ownerId = bRes.rows[0].owner_id;
    console.log(`[1] Found Owner ID: ${ownerId}, Building ID: ${buildingId}`);

    const fRes = await query(`SELECT id FROM floors WHERE building_id = $1 LIMIT 1`, [buildingId]);
    const floorId = fRes.rows[0].id;

    const testUnitNo = `T-AP17-${Date.now().toString().slice(-4)}`;
    const uRes = await query(
      `INSERT INTO units (floor_id, building_id, unit_no, base_rent, status)
       VALUES ($1, $2, $3, 20000, 'VACANT')
       RETURNING id, unit_no`,
      [floorId, buildingId, testUnitNo]
    );
    const unitId = uRes.rows[0].id;
    console.log(`[2] Created temporary test unit: ${testUnitNo} (ID: ${unitId})`);

    // Create a temporary tenant
    const testNid = `${Date.now().toString().slice(-10)}`;
    const tRes = await query(
      `INSERT INTO tenants (owner_id, full_name, phone, nid_number, status)
       VALUES ($1, 'AP17 Test Tenant', '01700001717', $2, 'ACTIVE')
       RETURNING id, full_name`,
      [ownerId, testNid]
    );
    const tenantId = tRes.rows[0].id;
    console.log(`[3] Created temporary test tenant: ID ${tenantId}`);

    // Setup an agreement that will expire in exactly 30 days
    const today = new Date();
    const startDate = new Date(today);
    startDate.setFullYear(startDate.getFullYear() - 1);
    const endDate30 = new Date(today);
    endDate30.setDate(endDate30.getDate() + 30);

    const startStr = startDate.toISOString().split('T')[0];
    const end30Str = endDate30.toISOString().split('T')[0];

    const moveInData = {
      unit_id: unitId,
      tenant_id: tenantId,
      start_date: startStr,
      end_date: end30Str,
      monthly_rent: 20000,
      annual_increment_percent: 10, // 10% increment
      advance_months: 1, // 20,000
      security_deposit: 40000, // 40,000
    };

    const ag1 = await agreementsService.moveIn(ownerId, ownerId, moveInData);
    console.log(`[4] Created active agreement ${ag1.id} expiring in 30 days on ${end30Str}`);

    // 5. Test checkLeaseExpiries (should detect 30 days reminder)
    const expiryRes1 = await agreementsService.checkLeaseExpiries(ownerId);
    console.log(`[5] Run 1 Expiry Check: Reminders sent = ${expiryRes1.reminders_sent}`);

    if (expiryRes1.reminders_sent < 1) {
      throw new Error(`Expected at least 1 reminder sent, got ${expiryRes1.reminders_sent}`);
    }

    // 6. Test deduplication (immediate second run should send 0 new reminders)
    const expiryRes2 = await agreementsService.checkLeaseExpiries(ownerId);
    console.log(`[6] Run 2 Expiry Check (Deduplication): Reminders sent = ${expiryRes2.reminders_sent}`);
    if (expiryRes2.reminders_sent !== 0) {
      throw new Error(`Deduplication failed! Expected 0 reminders, got ${expiryRes2.reminders_sent}`);
    }
    console.log('✅ Deduplication confirmed: 0 duplicate notifications sent.');

    // 7. Verify notification was recorded
    const notifs = await notificationsService.getNotifications(ownerId, { limit: 5 });
    const matchNotif = notifs.notifications.find((n) => n.link === `/agreements/${ag1.id}`);
    if (!matchNotif) {
      throw new Error('Notification record not found for agreement');
    }
    console.log(`✅ In-app notification confirmed: "${matchNotif.title}" (unread: ${!matchNotif.is_read})`);

    // 8. Test Renewal with automatic 10% increment calculation
    console.log('\n[7] Testing Agreement Renewal...');
    const renewalResult = await agreementsService.renewAgreement(ag1.id, ownerId, ownerId, {
      carry_deposits: true,
      annual_increment_percent: 10,
    });

    console.log(`[8] Renewal complete:
       Old Agreement ID: ${renewalResult.previous_agreement_id}
       New Agreement ID: ${renewalResult.new_agreement.id}
       Old Rent: $${renewalResult.rent_details.previous_rent}
       New Rent (10% inc): $${renewalResult.rent_details.new_rent}
       Advance Carried: $${renewalResult.deposits_carried.advance}
       Security Carried: $${renewalResult.deposits_carried.security}`);

    // Verify rent increment: 20000 * 1.10 = 22000
    if (Number(renewalResult.rent_details.new_rent) !== 22000) {
      throw new Error(`Expected renewed rent of 22000, got ${renewalResult.rent_details.new_rent}`);
    }
    console.log('✅ Rent increment formula verified: exactly $22,000.00');

    // Verify old agreement is EXPIRED
    const oldAgAfter = await agreementsService.getAgreementById(ag1.id, ownerId);
    if (oldAgAfter.status !== 'EXPIRED') {
      throw new Error(`Expected old agreement status EXPIRED, got ${oldAgAfter.status}`);
    }
    console.log('✅ Old agreement status confirmed EXPIRED');

    // Verify new agreement is ACTIVE and unit remains OCCUPIED
    const newAg = await agreementsService.getAgreementById(renewalResult.new_agreement.id, ownerId);
    if (newAg.status !== 'ACTIVE') {
      throw new Error(`Expected new agreement status ACTIVE, got ${newAg.status}`);
    }
    console.log('✅ New agreement status confirmed ACTIVE');

    // Verify deposits carried over to new agreement
    const newDeposits = await agreementsService.getAgreementDeposits(newAg.id, ownerId);
    console.log(`[9] New Agreement Deposit Balances:
       Advance: $${newDeposits.summary.advance_rent.balance} (expected 20000)
       Security: $${newDeposits.summary.security_deposit.balance} (expected 40000)`);

    if (Number(newDeposits.summary.advance_rent.balance) !== 20000 || Number(newDeposits.summary.security_deposit.balance) !== 40000) {
      throw new Error('Deposits did not carry over properly to new agreement');
    }
    console.log('✅ Deposit carryover verified with zero drift!');

    // Clean up test data
    await query(`DELETE FROM deposit_transactions WHERE agreement_id IN ($1, $2)`, [ag1.id, newAg.id]);
    await query(`DELETE FROM agreement_bills WHERE agreement_id IN ($1, $2)`, [ag1.id, newAg.id]);
    await query(`DELETE FROM agreements WHERE id IN ($1, $2)`, [ag1.id, newAg.id]);
    await query(`DELETE FROM units WHERE id = $1`, [unitId]);
    await query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);
    await query(`DELETE FROM notifications WHERE link IN ($1, $2)`, [`/agreements/${ag1.id}`, `/agreements/${newAg.id}`]);

    console.log('\n🎉 ALL AP-17 VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runAP17Tests();
