const { Router } = require('express');
const floorsController = require('./floors.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { updateFloorSchema } = require('./floors.schema');

const router = Router();

router.use(authenticate);

router.put(
  '/:id',
  rbac(['building.manage']),
  validate(updateFloorSchema),
  floorsController.updateFloor
);

router.delete(
  '/:id',
  rbac(['building.manage']),
  floorsController.deleteFloor
);

module.exports = router;
