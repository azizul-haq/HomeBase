const { Router } = require('express');
const buildingsController = require('./buildings.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  createBuildingSchema,
  updateBuildingSchema,
} = require('./buildings.schema');

const router = Router();

router.use(authenticate);

// List and detail (scoped by permission; sensitive fields stripped for maintenance-only staff in controller)
router.get(
  '/',
  rbac(['building.manage', 'unit.manage', 'agreement.manage', 'invoice.manage', 'meter.enter', 'maintenance.manage', 'notice.manage', 'report.view']),
  buildingsController.listBuildings
);
router.get(
  '/:id',
  rbac(['building.manage', 'unit.manage', 'agreement.manage', 'invoice.manage', 'meter.enter', 'maintenance.manage', 'notice.manage', 'report.view']),
  buildingsController.getBuilding
);

// Protected actions requiring building.manage
router.post(
  '/',
  rbac(['building.manage']),
  validate(createBuildingSchema),
  buildingsController.createBuilding
);

router.put(
  '/:id',
  rbac(['building.manage']),
  validate(updateBuildingSchema),
  buildingsController.updateBuilding
);

router.delete(
  '/:id',
  rbac([], ['OWNER']),
  buildingsController.deleteBuilding
);

module.exports = router;
