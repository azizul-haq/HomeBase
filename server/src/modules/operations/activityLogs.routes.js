const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');

router.use(authenticate);

router.get('/', authorize('OWNER'), operationsController.listActivityLogs);

module.exports = router;
