const cron = require('node-cron');
const { query } = require('../config/db');
const invoicesService = require('../modules/invoices/invoices.service');

function initCronJobs() {
  console.log('⏰ Initializing AMS background cron jobs...');

  // 1. Monthly Invoice Generation: Run at 01:00 on the 1st of every month (AP-11)
  cron.schedule('0 1 1 * *', async () => {
    console.log('[CRON] Running 1st-of-month invoice generation job...');
    try {
      const ownersRes = await query(`SELECT id FROM users WHERE role = 'OWNER' AND is_active = TRUE`);
      for (const owner of ownersRes.rows) {
        const res = await invoicesService.generateInvoices(owner.id, owner.id, {
          auto_adjust_advance: true,
        });
        console.log(`[CRON] Owner ${owner.id} invoices generated: ${res.generated_count}, skipped: ${res.skipped_count}`);
      }
    } catch (err) {
      console.error('[CRON] Error during monthly invoice generation:', err.message);
    }
  });

  // 2. Late Fee Assessment: Run at 02:00 daily (AP-15)
  cron.schedule('0 2 * * *', async () => {
    console.log('[CRON] Running daily late fee assessment job...');
    try {
      const ownersRes = await query(`SELECT id FROM users WHERE role = 'OWNER' AND is_active = TRUE`);
      for (const owner of ownersRes.rows) {
        const res = await invoicesService.assessLateFees(owner.id);
        if (res.assessed_count > 0) {
          console.log(`[CRON] Owner ${owner.id} assessed late fees on ${res.assessed_count} invoice(s)`);
        }
      }
    } catch (err) {
      console.error('[CRON] Error during late fee assessment job:', err.message);
    }
  });

  // 3. Lease Expiry Detection & Reminder Notifications: Run at 08:00 daily (AP-17)
  const agreementsService = require('../modules/agreements/agreements.service');
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON] Running daily lease expiry detection and reminder job...');
    try {
      const res = await agreementsService.checkLeaseExpiries(null);
      console.log(`[CRON] Lease expiry check completed. Checked: ${res.checked}, Reminders: ${res.reminders_sent}, Expired: ${res.expired_count}`);
    } catch (err) {
      console.error('[CRON] Error during lease expiry check:', err.message);
    }
  });

  console.log('✅ Background cron jobs initialized: Invoicing (0 1 1 * *), Late Fees (0 2 * * *), Expiries (0 8 * * *)');
}

module.exports = { initCronJobs };

