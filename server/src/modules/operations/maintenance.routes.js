const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const {
  maintenanceRequestSchema,
  assignMechanicSchema,
  updateMaintenanceStatusSchema,
} = require('./operations.schema');

router.use(authenticate);

router.get('/', rbac(['maintenance.manage']), operationsController.listMaintenance);
router.get('/:id', rbac(['maintenance.manage']), operationsController.getMaintenance);
router.post(
  '/',
  rbac(['maintenance.manage']),
  validate(maintenanceRequestSchema),
  operationsController.createMaintenance
);
router.patch(
  '/:id/assign',
  rbac(['maintenance.manage']),
  validate(assignMechanicSchema),
  operationsController.assignMechanic
);
router.patch(
  '/:id/status',
  rbac(['maintenance.manage']),
  validate(updateMaintenanceStatusSchema),
  operationsController.updateMaintenanceStatus
);

module.exports = router;
