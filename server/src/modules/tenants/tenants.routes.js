const { Router } = require('express');
const tenantsController = require('./tenants.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const upload = require('../../middleware/upload');
const {
  createTenantSchema,
  updateTenantSchema,
  familyMemberSchema,
  verifyNidSchema,
  inviteTenantSchema,
} = require('./tenants.schema');

const router = Router();

router.use(authenticate);

// List and detail
router.get('/', rbac(['tenant.manage', 'agreement.manage', 'payment.collect']), tenantsController.listTenants);
router.get('/:id', rbac(['tenant.manage', 'agreement.manage', 'payment.collect']), tenantsController.getTenant);

// Portal Invitation (Admin onboards tenant via invitation)
router.post(
  '/:id/invite',
  rbac(['tenant.manage']),
  validate(inviteTenantSchema),
  tenantsController.inviteTenant
);

// Actions requiring tenant.manage
router.post(
  '/',
  rbac(['tenant.manage']),
  validate(createTenantSchema),
  tenantsController.createTenant
);

router.put(
  '/:id',
  rbac(['tenant.manage']),
  validate(updateTenantSchema),
  tenantsController.updateTenant
);

router.delete(
  '/:id',
  rbac(['tenant.manage']),
  tenantsController.deleteTenant
);

// NID Verification (BR-T2)
router.patch(
  '/:id/nid-verify',
  rbac(['tenant.manage']),
  validate(verifyNidSchema),
  tenantsController.verifyNid
);

// Approve Tenant Verification & Tenancy Application
router.patch(
  '/:id/approve',
  rbac(['tenant.manage']),
  tenantsController.approveTenant
);

// Reject Tenant Application
router.patch(
  '/:id/reject',
  rbac(['tenant.manage']),
  tenantsController.rejectTenant
);

// Document / Photo upload to Supabase Storage
router.post(
  '/:id/upload',
  rbac(['tenant.manage']),
  upload.single('file'),
  tenantsController.uploadDocument
);

// Family Members CRUD
router.post(
  '/:id/family',
  rbac(['tenant.manage']),
  validate(familyMemberSchema),
  tenantsController.addFamilyMember
);

router.delete(
  '/:id/family/:familyId',
  rbac(['tenant.manage']),
  tenantsController.removeFamilyMember
);

module.exports = router;
