const { Router } = require('express');
const unitsController = require('./units.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  createUnitSchema,
  updateUnitSchema,
  bulkCreateUnitsSchema,
} = require('./units.schema');

const router = Router();

router.use(authenticate);

// Vacant KPI summary endpoint
router.get('/vacant', rbac(['unit.manage', 'building.manage', 'agreement.manage', 'report.view']), unitsController.getVacantSummary);

// List and detail (sensitive fields stripped for maintenance-only staff in controller)
router.get(
  '/',
  rbac(['unit.manage', 'building.manage', 'agreement.manage', 'invoice.manage', 'meter.enter', 'maintenance.manage', 'report.view']),
  unitsController.listUnits
);
router.get(
  '/:id',
  rbac(['unit.manage', 'building.manage', 'agreement.manage', 'invoice.manage', 'meter.enter', 'maintenance.manage', 'report.view']),
  unitsController.getUnit
);

// Protected actions requiring unit.manage
router.post(
  '/',
  rbac(['unit.manage']),
  validate(createUnitSchema),
  unitsController.createUnit
);

router.post(
  '/bulk',
  rbac(['unit.manage']),
  validate(bulkCreateUnitsSchema),
  unitsController.bulkCreateUnits
);

router.put(
  '/:id',
  rbac(['unit.manage']),
  validate(updateUnitSchema),
  unitsController.updateUnit
);

router.delete(
  '/:id',
  rbac(['unit.manage']),
  unitsController.deleteUnit
);

module.exports = router;
