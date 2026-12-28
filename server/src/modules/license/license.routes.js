const { Router } = require('express');
const licenseController = require('./license.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { updateBrandingSchema, renewLicenseSchema } = require('./license.schema');

const router = Router();

router.use(authenticate);

router.get('/me', authorize('OWNER', 'MANAGER'), licenseController.getMe);
router.patch('/branding', authorize('OWNER'), validate(updateBrandingSchema), licenseController.updateBranding);
router.post('/renew', authorize('OWNER'), validate(renewLicenseSchema), licenseController.submitRenewal);

module.exports = router;
