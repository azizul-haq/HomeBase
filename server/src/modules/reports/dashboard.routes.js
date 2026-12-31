const express = require('express');
const router = express.Router();
const reportsController = require('./reports.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');

router.use(authenticate);

router.get('/overview', rbac(['report.view']), reportsController.getOverview);
router.get('/summary', rbac(['report.view']), reportsController.getSummary);
router.get('/charts', rbac(['report.view']), reportsController.getCharts);

module.exports = router;
