const { z } = require('zod');

const createSetupInquirySchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(6, 'Phone number is required').max(30),
  email: z.string().trim().email('Please enter a valid email').max(150).optional().or(z.literal('')),
  building_name: z.string().trim().max(150).optional().or(z.literal('')),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  estimated_units: z.string().trim().max(80).optional().or(z.literal('')),
  plan_slug: z.string().trim().max(40).optional().default('growth'),
  billing_cycle: z.enum(['HALF_YEARLY', 'YEARLY']).optional().default('YEARLY'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

module.exports = {
  createSetupInquirySchema,
};
