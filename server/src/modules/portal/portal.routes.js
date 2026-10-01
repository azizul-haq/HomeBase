const express = require('express');
const router = express.Router();
const portalController = require('./portal.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');

router.use(authenticate);
router.use(authorize('TENANT', 'OWNER'));

router.get('/dashboard', portalController.getDashboard);
router.get('/invoices', portalController.getInvoices);
router.get('/payments', portalController.getPayments);
router.post('/pay-mock', portalController.payMock);
router.get('/maintenance', portalController.getMaintenance);
router.post('/maintenance', portalController.submitMaintenance);
router.get('/complaints', portalController.getComplaints);
router.post('/complaints', portalController.submitComplaint);

module.exports = router;

