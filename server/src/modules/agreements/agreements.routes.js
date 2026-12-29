const { Router } = require('express');
const agreementsController = require('./agreements.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { moveInSchema, updateAgreementSchema, depositTxnSchema } = require('./agreements.schema');

const router = Router();

router.use(authenticate);

// List and detail
router.get('/', rbac(['agreement.manage', 'invoice.manage', 'report.view']), agreementsController.listAgreements);
router.get(
  '/:id/pdf',
  rbac(['agreement.manage', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']),
  agreementsController.downloadAgreementPdf
);
router.get(
  '/:id/settlement/pdf',
  rbac(['agreement.manage', 'report.view'], ['OWNER', 'MANAGER', 'TENANT']),
  agreementsController.downloadSettlementPdf
);
router.get('/:id', rbac(['agreement.manage', 'invoice.manage', 'report.view']), agreementsController.getAgreement);

// Deposit ledger & live balance (AP-08)
router.get('/:id/deposits', rbac(['agreement.manage', 'invoice.manage', 'report.view']), agreementsController.getDeposits);
router.post(
  '/:id/deposits',
  rbac(['agreement.manage']),
  validate(depositTxnSchema),
  agreementsController.recordDeposit
);

// Agreement Utility Bills & Overrides (AP-09)
const billTypesController = require('../billTypes/billTypes.controller');
const { agreementBillsSchema } = require('../billTypes/billTypes.schema');

router.get('/:id/bills', rbac(['agreement.manage', 'invoice.manage', 'report.view']), billTypesController.getAgreementBills);
router.put(
  '/:id/bills',
  rbac(['agreement.manage']),
  validate(agreementBillsSchema),
  billTypesController.updateAgreementBills
);

// Actions requiring agreement.manage
router.post(
  '/move-in',
  rbac(['agreement.manage']),
  validate(moveInSchema),
  agreementsController.moveIn
);

router.put(
  '/:id',
  rbac(['agreement.manage']),
  validate(updateAgreementSchema),
  agreementsController.updateAgreement
);

// Move-out settlement (AP-16)
const { moveOutSchema, renewAgreementSchema } = require('./agreements.schema');

router.post(
  '/:id/move-out',
  rbac(['agreement.manage']),
  validate(moveOutSchema),
  agreementsController.moveOut
);

// Agreement Renewal & Expiry Monitoring (AP-17)
router.post(
  '/check-expiries',
  rbac(['agreement.manage']),
  agreementsController.checkExpiries
);

router.post(
  '/:id/renew',
  rbac(['agreement.manage']),
  validate(renewAgreementSchema),
  agreementsController.renewAgreement
);

router.delete(
  '/:id',
  rbac(['agreement.manage']),
  agreementsController.deleteAgreement
);

module.exports = router;

