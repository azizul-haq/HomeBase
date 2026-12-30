const { z } = require('zod');

const nullablePositiveInt = z.preprocess(
  (v) => (v === '' || v === undefined ? undefined : v === null ? null : Number(v)),
  z.number().int().min(1).nullable().optional()
);

const createOwnerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().max(20).optional().nullable().or(z.literal('')),
  workspace_name: z.string().max(150).optional().or(z.literal('')),
  workspace_slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(64)
    .optional()
    .nullable()
    .or(z.literal('')),
  plan_id: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().int().positive().nullable()
  ).optional().default(null),
  inquiry_id: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().int().positive().nullable()
  ).optional().default(null),
  billing_cycle: z.enum(['HALF_YEARLY', 'YEARLY']).optional().default('YEARLY'),
  setup_fee_paid: z.coerce.number().min(0).optional().default(0),
  maintenance_fee: z.coerce.number().min(0).optional().default(10000),
  max_units: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(1).nullable()
  ).optional().default(null),
  max_buildings: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(1).nullable()
  ).optional().default(null),
  expires_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional().or(z.literal('')),
  grace_days: z.coerce.number().int().min(0).max(90).optional().default(7),
  notes: z.string().max(1000).optional().nullable().or(z.literal('')),
});

const updateOwnerLicenseSchema = z.object({
  plan_id: z.preprocess(
    (v) => (v === '' ? null : v === undefined ? undefined : v === null ? null : Number(v)),
    z.number().int().positive().nullable().optional()
  ),
  workspace_name: z.string().min(1).max(150).optional(),
  billing_cycle: z.enum(['HALF_YEARLY', 'YEARLY']).optional(),
  setup_fee_paid: z.coerce.number().min(0).optional(),
  maintenance_fee: z.coerce.number().min(0).optional(),
  max_units: nullablePositiveInt,
  max_buildings: nullablePositiveInt,
  status: z.enum(['ACTIVE', 'GRACE', 'READ_ONLY', 'SUSPENDED']).optional(),
  expires_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  grace_days: z.coerce.number().int().min(0).max(90).optional(),
  notes: z.string().max(1000).optional().nullable(),
  record_payment: z
    .object({
      amount: z.coerce.number().positive(),
      billing_cycle: z.enum(['HALF_YEARLY', 'YEARLY']).default('YEARLY'),
      payment_method: z.enum(['BKASH', 'NAGAD', 'BANK', 'CASH']).default('CASH'),
      trx_id: z.string().trim().min(2).max(100),
      admin_note: z.string().max(500).optional().nullable(),
    })
    .optional(),
});

const reviewPaymentSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  admin_note: z.string().max(500).optional().nullable().or(z.literal('')),
});

const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().max(400).optional().nullable(),
  badge_text: z.string().trim().max(60).optional().nullable(),
  max_units: nullablePositiveInt,
  max_buildings: nullablePositiveInt,
  setup_fee: z.coerce.number().min(0).optional(),
  half_yearly_fee: z.coerce.number().min(0).optional(),
  yearly_fee: z.coerce.number().min(0).optional(),
  is_custom: z.boolean().optional(),
  is_popular: z.boolean().optional(),
  is_active: z.boolean().optional(),
  features: z.array(z.string().trim().min(2).max(200)).max(12).optional(),
});

const updateInquirySchema = z.object({
  status: z.enum(['PENDING', 'CONTACTED', 'CONVERTED', 'ARCHIVED']).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

module.exports = {
  createOwnerSchema,
  updateOwnerLicenseSchema,
  reviewPaymentSchema,
  updatePlanSchema,
  updateInquirySchema,
};
