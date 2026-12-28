const { z } = require('zod');

const createOwnerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().max(20).optional().nullable().or(z.literal('')),
  workspace_name: z.string().max(150).optional().or(z.literal('')),
  billing_cycle: z.enum(['MONTHLY', 'YEARLY']).optional().default('YEARLY'),
  setup_fee_paid: z.coerce.number().min(0).optional().default(0),
  maintenance_fee: z.coerce.number().min(0).optional().default(10000),
  max_units: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(1).nullable()
  ).optional().default(null),
  expires_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional().or(z.literal('')),
  grace_days: z.coerce.number().int().min(0).max(90).optional().default(7),
  notes: z.string().max(1000).optional().nullable().or(z.literal('')),
});

const updateOwnerLicenseSchema = z.object({
  workspace_name: z.string().min(1).max(150).optional(),
  billing_cycle: z.enum(['MONTHLY', 'YEARLY']).optional(),
  setup_fee_paid: z.coerce.number().min(0).optional(),
  maintenance_fee: z.coerce.number().min(0).optional(),
  max_units: z.preprocess(
    (v) => (v === '' ? null : v === undefined ? undefined : v === null ? null : Number(v)),
    z.number().int().min(1).nullable().optional()
  ),
  status: z.enum(['ACTIVE', 'GRACE', 'READ_ONLY', 'SUSPENDED']).optional(),
  expires_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').optional(),
  grace_days: z.coerce.number().int().min(0).max(90).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

const reviewPaymentSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  admin_note: z.string().max(500).optional().nullable().or(z.literal('')),
});

module.exports = {
  createOwnerSchema,
  updateOwnerLicenseSchema,
  reviewPaymentSchema,
};
