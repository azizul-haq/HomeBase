const { Router } = require('express');
const paymentsController = require('./payments.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  recordPaymentSchema,
  fifoCollectSchema,
  voidPaymentSchema,
} = require('./payments.schema');

const router = Router();

router.use(authenticate);

// View list and receipts
router.get('/', rbac(['payment.collect', 'payment.void', 'report.view']), paymentsController.listPayments);
router.get('/:id', rbac(['payment.collect', 'payment.void', 'report.view']), paymentsController.getPayment);
router.get('/:id/receipt', rbac(['payment.collect', 'payment.void', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']), paymentsController.getMoneyReceipt);
router.get('/:id/receipt/pdf', rbac(['payment.collect', 'payment.void', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']), paymentsController.downloadReceiptPdf);

// Actions requiring payment.collect
router.post(
  '/',
  rbac(['payment.collect']),
  validate(recordPaymentSchema),
  paymentsController.recordPayment
);

router.post(
  '/collect',
  rbac(['payment.collect']),
  validate(fifoCollectSchema),
  paymentsController.collectFifo
);

// Voiding requiring payment.void (AP-13)
router.patch(
  '/:id/void',
  rbac(['payment.void']),
  validate(voidPaymentSchema),
  paymentsController.voidPayment
);

module.exports = router;
