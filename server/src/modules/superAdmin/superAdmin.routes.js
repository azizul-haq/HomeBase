const { Router } = require('express');
const superAdminController = require('./superAdmin.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const {
  createOwnerSchema,
  updateOwnerLicenseSchema,
  reviewPaymentSchema,
  updatePlanSchema,
  updateInquirySchema,
} = require('./superAdmin.schema');

const router = Router();

router.use(authenticate);
router.use(authorize('SUPER_ADMIN'));

router.get('/overview', superAdminController.getOverview);
router.get('/owners', superAdminController.listOwners);
router.post('/owners', validate(createOwnerSchema), superAdminController.createOwner);
router.patch('/owners/:ownerId/license', validate(updateOwnerLicenseSchema), superAdminController.updateOwnerLicense);
router.get('/payments', superAdminController.listPayments);
router.patch('/payments/:id/review', validate(reviewPaymentSchema), superAdminController.reviewPayment);

router.get('/plans', superAdminController.listPlans);
router.patch('/plans/:id', validate(updatePlanSchema), superAdminController.updatePlan);
router.get('/inquiries', superAdminController.listInquiries);
router.patch('/inquiries/:id', validate(updateInquirySchema), superAdminController.updateInquiry);

module.exports = router;
