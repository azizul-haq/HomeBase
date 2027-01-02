const { query } = require('../config/db');
const invoicesService = require('../modules/invoices/invoices.service');
const agreementsService = require('../modules/agreements/agreements.service');

async function runMonthlyInvoices() {
  console.log('[CRON] Running 1st-of-month invoice generation job...');
  try {
    const ownersRes = await query(`SELECT id FROM users WHERE role = 'OWNER' AND is_active = TRUE`);
    for (const owner of ownersRes.rows) {
      const res = await invoicesService.generateInvoices(owner.id, owner.id, {
        auto_adjust_advance: true,
      });
      console.log(`[CRON] Owner ${owner.id} invoices generated: ${res.generated_count}, skipped: ${res.skipped_count}`);
    }
    return { success: true, message: 'Monthly invoices generation complete.' };
  } catch (err) {
    console.error('[CRON] Error during monthly invoice generation:', err.message);
    throw err;
  }
}

async function runLateFees() {
  console.log('[CRON] Running daily late fee assessment & rent reminder job...');
  try {
    const ownersRes = await query(`SELECT id FROM users WHERE role = 'OWNER' AND is_active = TRUE`);
    for (const owner of ownersRes.rows) {
      const res = await invoicesService.assessLateFees(owner.id);
      if (res.assessed_count > 0) {
        console.log(`[CRON] Owner ${owner.id} assessed late fees on ${res.assessed_count} invoice(s)`);
      }
    }
    const reminderRes = await invoicesService.sendAutomatedRentReminders(null);
    console.log(`[CRON] Automated rent reminders: checked=${reminderRes.checked}, sent=${reminderRes.reminders_sent}, emails=${reminderRes.emails_sent}`);
    return { success: true, message: 'Late fee assessment & automated rent reminders complete.', reminders: reminderRes };
  } catch (err) {
    console.error('[CRON] Error during late fee assessment job:', err.message);
    throw err;
  }
}

async function runRentReminders() {
  console.log('[CRON] Running automated tenant rent reminder job...');
  try {
    const res = await invoicesService.sendAutomatedRentReminders(null);
    console.log(`[CRON] Rent reminders complete. Checked: ${res.checked}, Sent: ${res.reminders_sent}, Emails: ${res.emails_sent}`);
    return { success: true, message: 'Automated rent reminders complete.', details: res };
  } catch (err) {
    console.error('[CRON] Error during automated rent reminders:', err.message);
    throw err;
  }
}

async function runLeaseExpiries() {
  console.log('[CRON] Running daily lease expiry detection and reminder job...');
  try {
    const res = await agreementsService.checkLeaseExpiries(null);
    console.log(`[CRON] Lease expiry check completed. Checked: ${res.checked}, Reminders: ${res.reminders_sent}, Expired: ${res.expired_count}`);
    return { success: true, message: 'Lease expiry detection complete.', details: res };
  } catch (err) {
    console.error('[CRON] Error during lease expiry check:', err.message);
    throw err;
  }
}

// Keep initCronJobs for local development backwards-compatibility if needed, or remove node-cron usage
// Because we're moving to Vercel, node-cron is not needed here.
function initCronJobs() {
  console.log('? Note: node-cron initialization has been replaced by Vercel Cron endpoints.');
}

module.exports = {
  initCronJobs,
  runMonthlyInvoices,
  runLateFees,
  runRentReminders,
  runLeaseExpiries,
};
