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

// List and detail
router.get('/', rbac([], ['OWNER', 'MANAGER']), buildingsController.listBuildings);
router.get('/:id', rbac([], ['OWNER', 'MANAGER']), buildingsController.getBuilding);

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
  rbac(['building.manage']),
  buildingsController.deleteBuilding
);

module.exports = router;
