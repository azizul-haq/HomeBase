const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');

router.use(authenticate);

// Minimal scoped lookup for logging complaints without granting full tenant.manage
router.get('/complaint-targets', rbac(['complaint.manage']), operationsController.listComplaintTargets);

module.exports = router;
