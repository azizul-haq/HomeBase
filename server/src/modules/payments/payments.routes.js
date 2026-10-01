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
router.get('/', paymentsController.listPayments);
router.get('/:id', paymentsController.getPayment);
router.get('/:id/receipt', paymentsController.getMoneyReceipt);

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
