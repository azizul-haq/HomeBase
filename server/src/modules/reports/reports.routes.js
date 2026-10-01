const express = require('express');
const router = express.Router();
const reportsController = require('./reports.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');

router.use(authenticate);

router.get('/monthly-collection', rbac(['report.view']), reportsController.getMonthlyCollection);
router.get('/due-report', rbac(['report.view']), reportsController.getDueReport);
router.get('/profit-loss', rbac(['report.view']), reportsController.getProfitLoss);

module.exports = router;
