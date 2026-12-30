const { Router } = require('express');
const floorsController = require('./floors.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { createFloorSchema, updateFloorSchema } = require('./floors.schema');

const router = Router({ mergeParams: true });

router.use(authenticate);

// Building nested routes: /api/v1/buildings/:buildingId/floors
router.get(
  '/',
  rbac(['building.manage', 'unit.manage', 'agreement.manage', 'maintenance.manage', 'report.view']),
  floorsController.listFloors
);
router.post(
  '/',
  rbac(['building.manage']),
  validate(createFloorSchema),
  floorsController.createFloor
);

module.exports = router;
