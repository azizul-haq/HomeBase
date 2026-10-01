const { query, pool } = require('../src/config/db');

async function seedExtras() {
  const OWNER_ID = 16;
  console.log('Seeding activity logs, notifications, and interactive mock pay state...');

  try {
    // 1. Adjust Tanvir's October invoice to UNPAID
    const tRes = await query('SELECT id FROM tenants WHERE nid_number = $1', ['19902692010001']);
    if (tRes.rows.length > 0) {
      const tenantId = tRes.rows[0].id;
      const invRes = await query('SELECT * FROM invoices WHERE tenant_id = $1 AND billing_month = $2', [tenantId, '2026-10-01']);
      if (invRes.rows.length > 0) {
        const inv = invRes.rows[0];
        await query('DELETE FROM payments WHERE invoice_id = $1', [inv.id]);
        await query("UPDATE invoices SET paid_amount = 0, status = 'UNPAID' WHERE id = $1", [inv.id]);
        console.log(`✅ Set Tanvir Ahmed's invoice (${inv.invoice_no}) to UNPAID (৳${inv.total}) for mock payment testing!`);
      }
    }

    // 2. Activity Logs for Owner 16
    console.log('Generating Activity Logs for Owner...');
    await query('DELETE FROM activity_logs WHERE owner_id = $1', [OWNER_ID]);

    const logs = [
      {
        action: 'INVOICES_GENERATED',
        entity: 'INVOICE',
        details: { month: '2026-10', total_invoices: 16, total_amount: 543722 },
        created_at: '2026-10-01T08:00:00Z',
      },
      {
        action: 'PAYMENT_COLLECTED',
        entity: 'PAYMENT',
        details: { receipt_no: 'REC-202610-0182', tenant_name: 'Nusrat Jahan', unit_no: 'A-102', amount: 32518, method: 'BKASH' },
        created_at: '2026-10-01T10:15:00Z',
      },
      {
        action: 'PAYMENT_COLLECTED',
        entity: 'PAYMENT',
        details: { receipt_no: 'REC-202610-0183', tenant_name: 'Engr. Mahmudur Rahman', unit_no: 'A-201', amount: 36518, method: 'BANK' },
        created_at: '2026-10-01T11:45:00Z',
      },
      {
        action: 'MAINTENANCE_CREATED',
        entity: 'MAINTENANCE_REQUEST',
        details: { ticket_title: 'Main circuit breaker tripping when AC starts', unit_no: 'B-202', priority: 'URGENT' },
        created_at: '2026-10-01T13:20:00Z',
      },
      {
        action: 'MECHANIC_ASSIGNED',
        entity: 'MAINTENANCE_REQUEST',
        details: { ticket_title: 'Elevator door safety sensor glitch', mechanic: 'Master Jahangir (Lift Tech)' },
        created_at: '2026-10-01T14:05:00Z',
      },
      {
        action: 'NOTICE_PUBLISHED',
        entity: 'NOTICE',
        details: { title: '💧 Bi-Monthly Overhead Water Tank Cleaning on Oct 10', pinned: true },
        created_at: '2026-10-01T15:30:00Z',
      },
      {
        action: 'COMPLAINT_RESOLVED',
        entity: 'COMPLAINT',
        details: { subject: 'Staircase tube-light fused on 3rd floor landing', resolution: 'Replaced 18W LED tube' },
        created_at: '2026-10-01T16:10:00Z',
      },
      {
        action: 'METER_READINGS_ENTERED',
        entity: 'METER_READING',
        details: { bill_type: 'Electricity', count: 16, billing_month: '2026-10' },
        created_at: '2026-10-01T17:00:00Z',
      },
      {
        action: 'STAFF_ROLE_ASSIGNED',
        entity: 'USER',
        details: { staff_name: 'Rafiqul Manager', email: 'manager.azizul@ams.com', role: 'MANAGER' },
        created_at: '2026-10-01T18:00:00Z',
      },
      {
        action: 'EXPENSE_RECORDED',
        entity: 'EXPENSE',
        details: { category: 'Security & Guard', payee: 'Elite Force Security Bangladesh Ltd', amount: 32000 },
        created_at: '2026-10-01T19:00:00Z',
      },
    ];

    for (const l of logs) {
      await query(
        `INSERT INTO activity_logs (owner_id, user_id, action, entity, details, ip, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [OWNER_ID, OWNER_ID, l.action, l.entity, JSON.stringify(l.details), '127.0.0.1', l.created_at]
      );
    }
    console.log(`✅ Seeded ${logs.length} activity logs for owner.`);

    // 3. Notifications for Owner 16
    console.log('Generating Notifications for Owner...');
    await query('DELETE FROM notifications WHERE user_id = $1', [OWNER_ID]);

    const notifications = [
      {
        title: '⚠️ Lease Expiring Soon',
        message: 'Lease contract for Unit A-401 (Tariqul Islam) will expire in 24 days. Review terms and renew.',
        link: '/agreements',
        is_read: false,
        created_at: '2026-10-01T09:00:00Z',
      },
      {
        title: '🚨 Urgent Maintenance Alert',
        message: 'High priority ticket opened: Circuit breaker tripping on AC start for Unit B-202.',
        link: '/operations/maintenance',
        is_read: false,
        created_at: '2026-10-01T13:22:00Z',
      },
      {
        title: '💬 New Tenant Feedback / Complaint',
        message: 'Tenant Shakil Ahmed submitted a feedback regarding morning trash collection.',
        link: '/operations/complaints',
        is_read: false,
        created_at: '2026-10-01T15:00:00Z',
      },
      {
        title: '🧾 October Rent Collection Started',
        message: '12 payments received so far for October billing. 82% collection rate achieved.',
        link: '/billing/payments',
        is_read: true,
        created_at: '2026-10-01T18:00:00Z',
      },
    ];

    for (const n of notifications) {
      await query(
        `INSERT INTO notifications (user_id, title, message, link, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [OWNER_ID, n.title, n.message, n.link, n.is_read, n.created_at]
      );
    }
    console.log(`✅ Seeded ${notifications.length} interactive notifications for Owner.`);

    // 4. Notifications for Tenant (User 18 - Tanvir Ahmed)
    const tUser = (await query('SELECT id FROM users WHERE email = $1', ['tanvir.ahmed@ams.com'])).rows[0];
    if (tUser) {
      await query('DELETE FROM notifications WHERE user_id = $1', [tUser.id]);
      await query(
        `INSERT INTO notifications (user_id, title, message, link, is_read, created_at)
         VALUES 
         ($1, '📄 October 2026 Rent Bill Issued', 'Your monthly rent & utilities bill is ready. Due date: Oct 10, 2026.', '/portal/invoices', false, '2026-10-01T08:00:00Z'),
         ($1, '💧 Notice: Overhead Water Tank Cleaning', 'Scheduled maintenance on Oct 10 from 10 AM - 3 PM.', '/portal/dashboard', false, '2026-10-01T10:00:00Z')`,
        [tUser.id]
      );
      console.log('✅ Seeded notifications for Tenant Tanvir Ahmed.');
    }

    console.log('🎉 All extra audit, notification, and test states successfully configured!');
  } catch (err) {
    console.error('Error in seedExtras:', err);
  } finally {
    await pool.end();
  }
}

seedExtras();
