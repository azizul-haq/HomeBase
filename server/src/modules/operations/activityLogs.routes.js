const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');

router.use(authenticate);

router.get('/', rbac(['staff.manage']), operationsController.listActivityLogs);

module.exports = router;
