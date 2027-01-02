const express = require('express');
const router = express.Router();
const { runMonthlyInvoices, runLateFees, runRentReminders, runLeaseExpiries } = require('../../utils/cronJobs');

// Middleware to verify Vercel Cron Secret
function verifyCronSecret(req, res, next) {
  const authHeader = req.headers.authorization;
  const cronSecret = process.env.CRON_SECRET;

  // M6: Always fail closed when CRON_SECRET is unset
  if (!cronSecret) {
    console.warn('CRON_SECRET environment variable is not set — rejecting cron request.');
    return res.status(503).json({ error: 'Unauthorized: CRON_SECRET not configured' });
  }
  if (authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized: Invalid CRON_SECRET' });
  }

  return next();
}

// Apply the middleware to all cron routes
router.use(verifyCronSecret);

// Endpoint for Monthly Invoice Generation
router.get('/monthly-invoices', async (req, res) => {
  try {
    const result = await runMonthlyInvoices();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint for Daily Late Fee Assessment & Automated Rent Reminders
router.get('/late-fees', async (req, res) => {
  try {
    const result = await runLateFees();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint for Standalone Daily Tenant Rent Reminders
router.get('/rent-reminders', async (req, res) => {
  try {
    const result = await runRentReminders();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint for Lease Expiries Check
router.get('/lease-expiries', async (req, res) => {
  try {
    const result = await runLeaseExpiries();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
