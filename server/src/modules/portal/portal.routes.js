const express = require('express');
const router = express.Router();
const portalController = require('./portal.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');
const upload = require('../../middleware/upload');

router.use(authenticate);
router.use(authorize('TENANT', 'OWNER'));

// Tenant Onboarding & Application
router.get('/available-buildings', portalController.getAvailableBuildings);
router.get('/available-units', portalController.getAvailableUnits);
router.get('/onboarding-status', portalController.getOnboardingStatus);
router.post('/upload', upload.single('file'), portalController.uploadDocument);
router.post('/submit-onboarding', portalController.submitOnboarding);
router.patch('/profile', portalController.updateProfile);

// Active Tenancy Portal Features
router.get('/dashboard', portalController.getDashboard);
router.get('/lease-details', portalController.getLeaseDetails);
router.get('/meter-readings', portalController.getMeterReadings);
router.get('/invoices', portalController.getInvoices);
router.get('/payments', portalController.getPayments);
router.post('/pay-mock', portalController.payMock);
router.get('/maintenance', portalController.getMaintenance);
router.post('/maintenance', portalController.submitMaintenance);
router.get('/complaints', portalController.getComplaints);
router.post('/complaints', portalController.submitComplaint);

module.exports = router;

