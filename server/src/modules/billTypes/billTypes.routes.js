const { Router } = require('express');
const billTypesController = require('./billTypes.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  createBillTypeSchema,
  updateBillTypeSchema,
  agreementBillsSchema,
} = require('./billTypes.schema');

const router = Router();

router.use(authenticate);

// Global bill catalog
router.get('/', rbac([], ['OWNER', 'MANAGER']), billTypesController.listBillTypes);
router.get('/:id', rbac([], ['OWNER', 'MANAGER']), billTypesController.getBillType);

router.post(
  '/',
  rbac([], ['OWNER']),
  validate(createBillTypeSchema),
  billTypesController.createBillType
);

router.put(
  '/:id',
  rbac([], ['OWNER']),
  validate(updateBillTypeSchema),
  billTypesController.updateBillType
);

router.delete(
  '/:id',
  rbac([], ['OWNER']),
  billTypesController.deleteBillType
);

module.exports = router;
