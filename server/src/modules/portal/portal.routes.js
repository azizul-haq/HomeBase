const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const portalController = require('./portal.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const upload = require('../../middleware/upload');
const {
  payMockSchema,
  createMaintenanceSchema,
  createComplaintSchema,
  updateProfileSchema,
  familyMemberSchema,
} = require('./portal.schema');

const joinCodeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many Join Code lookup attempts. Please try again in a few minutes.',
  },
});

function guardPaymentSandbox(req, res, next) {
  if (String(process.env.ENABLE_PAYMENT_SANDBOX || '').toLowerCase() === 'false') {
    return res.status(403).json({
      success: false,
      message: 'Online payment sandbox is disabled in this environment.',
    });
  }
  return next();
}

router.use(authenticate);

// Tenant Onboarding & Application (read previews allow TENANT/OWNER; mutating routes strictly TENANT)
router.get('/available-buildings', authorize('TENANT', 'OWNER'), joinCodeRateLimiter, portalController.getAvailableBuildings);
router.get('/available-units', authorize('TENANT', 'OWNER'), joinCodeRateLimiter, portalController.getAvailableUnits);
router.get('/onboarding-status', authorize('TENANT', 'OWNER'), portalController.getOnboardingStatus);
router.post('/upload', authorize('TENANT'), upload.single('file'), portalController.uploadDocument);
router.post('/submit-onboarding', authorize('TENANT'), portalController.submitOnboarding);
router.patch('/profile', authorize('TENANT'), validate(updateProfileSchema), portalController.updateProfile);
router.get('/family', authorize('TENANT', 'OWNER'), portalController.getFamilyMembers);
router.post('/family', authorize('TENANT'), validate(familyMemberSchema), portalController.addFamilyMember);
router.delete('/family/:familyId', authorize('TENANT'), portalController.removeFamilyMember);

// Active Tenancy Portal Features
router.get('/dashboard', authorize('TENANT', 'OWNER'), portalController.getDashboard);
router.get('/lease-details', authorize('TENANT', 'OWNER'), portalController.getLeaseDetails);
router.get('/meter-readings', authorize('TENANT', 'OWNER'), portalController.getMeterReadings);
router.get('/invoices', authorize('TENANT', 'OWNER'), portalController.getInvoices);
router.get('/payments', authorize('TENANT', 'OWNER'), portalController.getPayments);
router.post('/pay-mock', authorize('TENANT'), guardPaymentSandbox, validate(payMockSchema), portalController.payMock);
router.get('/maintenance', authorize('TENANT', 'OWNER'), portalController.getMaintenance);
router.post('/maintenance', authorize('TENANT'), validate(createMaintenanceSchema), portalController.submitMaintenance);
router.get('/complaints', authorize('TENANT', 'OWNER'), portalController.getComplaints);
router.post('/complaints', authorize('TENANT'), validate(createComplaintSchema), portalController.submitComplaint);

module.exports = router;

