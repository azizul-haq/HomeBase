const express = require('express');
const router = express.Router();
const { runMonthlyInvoices, runLateFees, runLeaseExpiries } = require('../../utils/cronJobs');

// Middleware to verify Vercel Cron Secret
function verifyCronSecret(req, res, next) {
  const authHeader = req.headers.authorization;
  const cronSecret = process.env.CRON_SECRET;
  
  if (!cronSecret) {
    console.warn('CRON_SECRET environment variable is not set!');
    // If not set, you can either block it or allow it for local testing.
    // For safety, we reject if it's missing in production.
    if (process.env.NODE_ENV === 'production') {
      return res.status(401).json({ error: 'Unauthorized: CRON_SECRET not configured' });
    }
  } else if (authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized: Invalid CRON_SECRET' });
  }
  
  next();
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

// Endpoint for Daily Late Fee Assessment
router.get('/late-fees', async (req, res) => {
  try {
    const result = await runLateFees();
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
