const { Router } = require('express');
const authController = require('./auth.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const {
  registerSchema,
  registerTenantSchema,
  loginSchema,
  changePasswordSchema,
  acceptTenantInviteSchema,
} = require('./auth.schema');

const router = Router();

// Public routes
router.post('/register', validate(registerSchema), authController.register);
router.post('/register-tenant', validate(registerTenantSchema), authController.registerTenant);
router.post('/login', validate(loginSchema), authController.login);
router.get('/invite/:token', authController.getInvite);
router.post('/accept-invite', validate(acceptTenantInviteSchema), authController.acceptInvite);

// Protected routes
router.get('/me', authenticate, authController.getMe);
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
