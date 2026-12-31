const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('./auth.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const {
  registerSchema,
  registerTenantSchema,
  loginSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  acceptTenantInviteSchema,
  updateProfileSchema,
} = require('./auth.schema');

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
  },
});

const inviteLookupRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many invitation lookup requests. Please try again shortly.',
  },
});

// Public routes
router.get('/config', authController.getPublicConfig);
router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/register-tenant', authRateLimiter, validate(registerTenantSchema), authController.registerTenant);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.get('/invite/:token', inviteLookupRateLimiter, authController.getInvite);
router.post('/accept-invite', authRateLimiter, validate(acceptTenantInviteSchema), authController.acceptInvite);

// Protected routes
router.get('/me', authenticate, authController.getMe);
router.get('/profile', authenticate, authController.getProfile);
router.patch('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.post(
  '/profile/photo',
  authenticate,
  upload.profilePhoto.single('file'),
  authController.uploadProfilePhoto
);
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
