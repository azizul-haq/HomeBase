const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const { CLIENT_URL, UPLOAD_DIR } = require('./config/env');
const { checkHealth } = require('./config/db');
const { AppError, errorHandler } = require('./middleware/error');

// Ensure uploads directory exists
try {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('Could not create UPLOAD_DIR (this is expected in serverless read-only environments):', err.message);
}

const app = express();
app.set('trust proxy', 1);

// Security and utility middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const allowedOrigins = (CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const LOCAL_DEV_ORIGIN_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.replace(/\/$/, '');
    if (
      allowedOrigins.length === 0 ||
      allowedOrigins.includes(cleanOrigin) ||
      (process.env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_RE.test(cleanOrigin))
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads serving
app.use('/uploads', express.static(UPLOAD_DIR));

// Health check endpoint
app.get(['/health', '/api/v1/health'], async (req, res) => {
  const dbHealth = await checkHealth();
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.status(dbHealth.connected ? 200 : 503).json({
    success: dbHealth.connected,
    service: 'Apartment Management System API',
    version: '1.0.0',
    db: dbHealth.connected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
    ...(isProd ? {} : { details: dbHealth }),
  });
});

// Auth & Staff routes
const authRoutes = require('./modules/auth/auth.routes');
const staffRoutes = require('./modules/staff/staff.routes');
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/staff', staffRoutes);

// Property routes: Buildings, Floors, Units
const buildingsRoutes = require('./modules/buildings/buildings.routes');
const floorsRoutes = require('./modules/floors/floors.routes');
const directFloorsRoutes = require('./modules/floors/directFloors.routes');
const unitsRoutes = require('./modules/units/units.routes');

app.use('/api/v1/buildings', buildingsRoutes);
app.use('/api/v1/buildings/:buildingId/floors', floorsRoutes);
app.use('/api/v1/floors', directFloorsRoutes);
app.use('/api/v1/units', unitsRoutes);

// Tenants routes
const tenantsRoutes = require('./modules/tenants/tenants.routes');
app.use('/api/v1/tenants', tenantsRoutes);

// Agreements & Move-In routes
const agreementsRoutes = require('./modules/agreements/agreements.routes');
app.use('/api/v1/agreements', agreementsRoutes);

// Billing Catalog & Utility types (AP-09)
const billTypesRoutes = require('./modules/billTypes/billTypes.routes');
app.use('/api/v1/bill-types', billTypesRoutes);

// Meter Readings (AP-10)
const meterReadingsRoutes = require('./modules/meterReadings/meterReadings.routes');
app.use('/api/v1/meter-readings', meterReadingsRoutes);

// Invoices & Billing Engine (AP-11)
const invoicesRoutes = require('./modules/invoices/invoices.routes');
app.use('/api/v1/invoices', invoicesRoutes);

// Payments & Receipts (AP-12 & AP-13)
const paymentsRoutes = require('./modules/payments/payments.routes');
app.use('/api/v1/payments', paymentsRoutes);

// Notifications (AP-17 & AP-19)
const notificationsRoutes = require('./modules/notifications/notifications.routes');
app.use('/api/v1/notifications', notificationsRoutes);

// Expenses & Categories (AP-18)
const expensesRoutes = require('./modules/expenses/expenses.routes');
const expenseCategoriesRoutes = require('./modules/expenses/expenseCategories.routes');
app.use('/api/v1/expenses', expensesRoutes);
app.use('/api/v1/expense-categories', expenseCategoriesRoutes);

// Operations Hub (AP-19)
const operationsRoutes = require('./modules/operations/operations.routes');
const mechanicsRoutes = require('./modules/operations/mechanics.routes');
const maintenanceRoutes = require('./modules/operations/maintenance.routes');
const complaintsRoutes = require('./modules/operations/complaints.routes');
const noticesRoutes = require('./modules/operations/notices.routes');
const activityLogsRoutes = require('./modules/operations/activityLogs.routes');

app.use('/api/v1/operations', operationsRoutes);
app.use('/api/v1/mechanics', mechanicsRoutes);
app.use('/api/v1/maintenance', maintenanceRoutes);
app.use('/api/v1/complaints', complaintsRoutes);
app.use('/api/v1/notices', noticesRoutes);
app.use('/api/v1/activity-logs', activityLogsRoutes);

// Tenant Portal & Analytics Reports (AP-20)
const portalRoutes = require('./modules/portal/portal.routes');
const dashboardRoutes = require('./modules/reports/dashboard.routes');
const reportsRoutes = require('./modules/reports/reports.routes');

app.use('/api/v1/portal', portalRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/reports', reportsRoutes);

// Cron Jobs via Vercel Cron
const cronRoutes = require('./modules/cron/cron.routes');
app.use('/api/v1/cron', cronRoutes);

// Public SaaS Plans & Setup Inquiries
const publicRoutes = require('./modules/public/public.routes');
app.use('/api/v1/public', publicRoutes);

// SaaS Licensing & Super Admin
const superAdminRoutes = require('./modules/superAdmin/superAdmin.routes');
const licenseRoutes = require('./modules/license/license.routes');
app.use('/api/v1/super-admin', superAdminRoutes);
app.use('/api/v1/license', licenseRoutes);

// Root API response
app.get('/api/v1', (req, res) => {
  res.json({
    success: true,
    message: 'AMS API v1 operational',
  });
});

// 404 Route handler
app.use('*', (req, res, next) => {
  next(new AppError(`Endpoint ${req.originalUrl} not found`, 404));
});

// Global Central Error Handler
app.use(errorHandler);

module.exports = app;
