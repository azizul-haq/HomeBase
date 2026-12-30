const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const publicController = require('./public.controller');
const { validate } = require('../../middleware/validate');
const { createSetupInquirySchema } = require('./public.schema');

const router = Router();

const publicWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many setup requests from this IP. Please try again later.',
  },
});

const publicReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
  },
});

router.get('/plans', publicController.listPlans);
router.get('/workspace/:code', publicReadLimiter, publicController.getWorkspaceByCode);
router.post(
  '/setup-inquiries',
  publicWriteLimiter,
  validate(createSetupInquirySchema),
  publicController.submitInquiry
);

module.exports = router;
