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
router.get('/', billTypesController.listBillTypes);
router.get('/:id', billTypesController.getBillType);

router.post(
  '/',
  rbac(['building.manage']),
  validate(createBillTypeSchema),
  billTypesController.createBillType
);

router.put(
  '/:id',
  rbac(['building.manage']),
  validate(updateBillTypeSchema),
  billTypesController.updateBillType
);

router.delete(
  '/:id',
  rbac(['building.manage']),
  billTypesController.deleteBillType
);

module.exports = router;
