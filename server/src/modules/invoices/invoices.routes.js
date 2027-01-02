const { Router } = require('express');
const invoicesController = require('./invoices.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  generateInvoicesSchema,
  cancelInvoiceSchema,
} = require('./invoices.schema');

const router = Router();

router.use(authenticate);

// List & view
router.get('/', rbac(['invoice.manage', 'payment.collect', 'report.view']), invoicesController.listInvoices);
router.get('/precheck', rbac(['invoice.manage']), invoicesController.precheckInvoices);
router.get('/dues', rbac(['invoice.manage', 'report.view']), invoicesController.getAgingDues);
router.get('/:id', rbac(['invoice.manage', 'payment.collect', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']), invoicesController.getInvoice);
router.get('/:id/pdf', rbac(['invoice.manage', 'payment.collect', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']), invoicesController.downloadInvoicePdf);

// Late fees (AP-15)
router.post(
  '/late-fees/run',
  rbac(['invoice.manage']),
  invoicesController.runLateFeeJob
);

router.post(
  '/:id/waive-late-fee',
  rbac(['invoice.manage']),
  invoicesController.waiveLateFee
);

// Actions requiring invoice.manage
router.post(
  '/generate',
  rbac(['invoice.manage']),
  validate(generateInvoicesSchema),
  invoicesController.generateInvoices
);

router.post(
  '/:id/cancel',
  rbac(['invoice.manage']),
  validate(cancelInvoiceSchema),
  invoicesController.cancelInvoice
);

// Rent due reminders (in-app tenant portal notification + email)
router.post(
  '/reminders/run',
  rbac(['invoice.manage', 'payment.collect']),
  invoicesController.runRentReminders
);

router.post(
  '/:id/remind',
  rbac(['invoice.manage', 'payment.collect']),
  invoicesController.sendInvoiceReminder
);

module.exports = router;
