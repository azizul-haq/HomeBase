const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { mechanicSchema } = require('./operations.schema');

router.use(authenticate);

router.get('/', rbac(['maintenance.manage']), operationsController.listMechanics);
router.get('/:id', rbac(['maintenance.manage']), operationsController.getMechanic);
router.post('/', rbac(['maintenance.manage']), validate(mechanicSchema), operationsController.createMechanic);
router.put('/:id', rbac(['maintenance.manage']), validate(mechanicSchema), operationsController.updateMechanic);
router.delete('/:id', rbac(['maintenance.manage']), operationsController.deleteMechanic);

module.exports = router;
