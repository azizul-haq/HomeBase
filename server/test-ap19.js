const { query } = require('./src/config/db');
const operationsService = require('./src/modules/operations/operations.service');

async function runAP19Tests() {
  console.log('🧪 Starting AP-19 (Operations Hub & Lifecycle) Verification Test...\n');

  try {
    // 1. Get an existing owner, building, and tenant
    const bRes = await query(`SELECT id, owner_id FROM buildings LIMIT 1`);
    if (!bRes.rows.length) throw new Error('No buildings found in database.');
    const buildingId = bRes.rows[0].id;
    const ownerId = bRes.rows[0].owner_id;

    const tRes = await query(`SELECT id FROM tenants WHERE owner_id = $1 LIMIT 1`, [ownerId]);
    if (!tRes.rows.length) throw new Error('No tenants found in database.');
    const tenantId = tRes.rows[0].id;

    console.log(`[1] Workspace Context: Owner ${ownerId}, Building ${buildingId}, Tenant ${tenantId}`);

    // 2. Test Mechanics CRUD
    console.log('\n[2] Testing Mechanics Registry...');
    const mech = await operationsService.createMechanic(ownerId, {
      name: 'Rahim Plumber',
      skill: 'Sanitary & Plumbing',
      phone: '01811223344',
      address: 'Dhanmondi, Dhaka',
    });
    console.log(`✅ Mechanic created: #${mech.id} "${mech.name}" (${mech.skill})`);

    // 3. Test Maintenance Lifecycle & State Transitions
    console.log('\n[3] Testing Maintenance Request Pipeline...');
    const ticket = await operationsService.createMaintenance(ownerId, ownerId, {
      building_id: buildingId,
      title: 'Master Bathroom Pipe Leakage',
      description: 'Severe water leak under vanity counter',
      category: 'Plumbing',
      priority: 'HIGH',
    });
    console.log(`✅ Maintenance ticket #${ticket.id} created with status "${ticket.status}"`);

    // Step A: Assign mechanic (transitions to ASSIGNED)
    const assignedTicket = await operationsService.assignMechanic(ticket.id, ownerId, ownerId, mech.id);
    if (assignedTicket.status !== 'ASSIGNED') {
      throw new Error(`Expected status ASSIGNED, got ${assignedTicket.status}`);
    }
    console.log(`✅ Step A passed: Assigned to mechanic ${mech.name}, status = "${assignedTicket.status}"`);

    // Step B: Attempt to delete mechanic with active task (must fail with 400)
    let deletePrevented = false;
    try {
      await operationsService.deleteMechanic(mech.id, ownerId);
    } catch (err) {
      if (err.statusCode === 400) {
        deletePrevented = true;
        console.log(`✅ Step B passed: Deleting busy mechanic prevented with 400: "${err.message}"`);
      }
    }
    if (!deletePrevented) throw new Error('Mechanic with active tasks was deleted!');

    // Step C: Advance to IN_PROGRESS
    const inProgressTicket = await operationsService.updateMaintenanceStatus(ticket.id, ownerId, ownerId, {
      status: 'IN_PROGRESS',
    });
    if (inProgressTicket.status !== 'IN_PROGRESS') {
      throw new Error(`Expected status IN_PROGRESS, got ${inProgressTicket.status}`);
    }
    console.log(`✅ Step C passed: Status advanced to "${inProgressTicket.status}"`);

    // Step D: Advance to RESOLVED with cost and linked expense creation (AP-18 & AP-19 bridge)
    const resolvedTicket = await operationsService.updateMaintenanceStatus(ticket.id, ownerId, ownerId, {
      status: 'RESOLVED',
      cost: 1800,
      create_expense: true,
    });
    if (resolvedTicket.status !== 'RESOLVED' || !resolvedTicket.resolved_at) {
      throw new Error('Expected status RESOLVED with resolved_at timestamp');
    }
    console.log(`✅ Step D passed: Status advanced to "${resolvedTicket.status}", resolved_at stamped.`);
    if (resolvedTicket.created_expense) {
      console.log(`✅ Expense bridge confirmed: Linked Expense #${resolvedTicket.created_expense.id} (৳${resolvedTicket.created_expense.amount}) created automatically!`);
    }

    // Step E: Close ticket
    const closedTicket = await operationsService.updateMaintenanceStatus(ticket.id, ownerId, ownerId, {
      status: 'CLOSED',
    });
    if (closedTicket.status !== 'CLOSED') {
      throw new Error(`Expected status CLOSED, got ${closedTicket.status}`);
    }
    console.log(`✅ Step E passed: Ticket closed successfully.`);

    // Step F: Test invalid state jump (CLOSED -> IN_PROGRESS must fail with 400)
    let invalidJumpPrevented = false;
    try {
      await operationsService.updateMaintenanceStatus(ticket.id, ownerId, ownerId, {
        status: 'IN_PROGRESS',
      });
    } catch (err) {
      if (err.statusCode === 400) {
        invalidJumpPrevented = true;
        console.log(`✅ Step F passed: Invalid state transition rejected with 400: "${err.message}"`);
      }
    }
    if (!invalidJumpPrevented) throw new Error('Invalid state transition was permitted!');

    // 4. Test Complaints Workflow
    console.log('\n[4] Testing Complaints Workflow...');
    const complaint = await operationsService.createComplaint(ownerId, {
      tenant_id: tenantId,
      subject: 'Elevator noise during night',
      description: 'The lift motor creates vibrating noise after 11 PM on the 4th floor.',
    });
    console.log(`✅ Complaint filed: #${complaint.id} "${complaint.subject}" (Status: ${complaint.status})`);

    const respondedComplaint = await operationsService.respondComplaint(complaint.id, ownerId, ownerId, {
      status: 'RESOLVED',
      response: 'Technician inspected elevator pulley and lubricated guide rails. Problem resolved.',
    });
    if (respondedComplaint.status !== 'RESOLVED' || !respondedComplaint.response) {
      throw new Error('Complaint response was not recorded properly');
    }
    console.log(`✅ Complaint resolved: "${respondedComplaint.response}" by ${respondedComplaint.responded_by_name}`);

    // 5. Test Notices Board & Pinned Sorting
    console.log('\n[5] Testing Notice Board & Pinned Ranking...');
    const notice1 = await operationsService.createNotice(ownerId, ownerId, {
      title: 'Routine Water Tank Cleaning',
      body: 'Water supply will be suspended between 2 PM to 5 PM this Sunday.',
      is_pinned: false,
    });

    const notice2 = await operationsService.createNotice(ownerId, ownerId, {
      title: 'URGENT: Generator Maintenance Tonight',
      body: 'Standby generator scheduled overhaul tonight from 1 AM to 4 AM.',
      is_pinned: true,
    });

    const noticesList = await operationsService.getNotices(ownerId, {});
    console.log(`✅ Retrieved ${noticesList.length} notices. First notice: "${noticesList[0].title}" (is_pinned: ${noticesList[0].is_pinned})`);

    if (noticesList[0].id !== notice2.id || !noticesList[0].is_pinned) {
      throw new Error('Pinned notice was NOT sorted to the top of the list!');
    }
    console.log('✅ Pinned notice priority sorting verified.');

    // 6. Test Activity Logs
    console.log('\n[6] Testing Activity Logs Audit Trail...');
    const logs = await operationsService.getActivityLogs(ownerId, { limit: 5 });
    console.log(`✅ Retrieved ${logs.data.length} recent activity logs:`);
    logs.data.forEach((l) => console.log(`   - [${l.action}] on ${l.entity} by ${l.user_name || 'System'}`));
    if (logs.data.length === 0) throw new Error('Expected activity logs to be present');

    // Clean up test data
    if (resolvedTicket.created_expense) {
      await query(`DELETE FROM expenses WHERE id = $1`, [resolvedTicket.created_expense.id]);
    }
    await query(`DELETE FROM maintenance_requests WHERE id = $1`, [ticket.id]);
    await operationsService.deleteMechanic(mech.id, ownerId);
    await query(`DELETE FROM complaints WHERE id = $1`, [complaint.id]);
    await operationsService.deleteNotice(notice1.id, ownerId);
    await operationsService.deleteNotice(notice2.id, ownerId);

    console.log('\n🎉 ALL AP-19 VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runAP19Tests();
