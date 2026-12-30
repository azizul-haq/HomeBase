const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');

router.use(authenticate);

// Owner-only immutable deletion & void audit trail (zero edit/delete endpoints)
router.get('/deletions', authorize('OWNER'), operationsController.listDeletionAuditLogs);
router.get('/', authorize('OWNER'), operationsController.listActivityLogs);

module.exports = router;
