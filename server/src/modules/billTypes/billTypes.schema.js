const { z } = require('zod');

const createBillTypeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(60),
  calc: z.enum(['FIXED', 'METERED', 'ONE_TIME'], {
    required_error: 'Calculation type is required (FIXED, METERED, or ONE_TIME)',
  }),
  default_amount: z.coerce.number().min(0, 'Default amount must be non-negative'),
  fixed_service_charge: z.coerce.number().min(0, 'Fixed service charge must be non-negative').default(0),
  is_active: z.boolean().default(true),
});

const updateBillTypeSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  calc: z.enum(['FIXED', 'METERED', 'ONE_TIME']).optional(),
  default_amount: z.coerce.number().min(0).optional(),
  fixed_service_charge: z.coerce.number().min(0).optional(),
  is_active: z.boolean().optional(),
});

const agreementBillsSchema = z.object({
  bills: z.array(
    z.object({
      bill_type_id: z.coerce.number().int().positive('Valid bill_type_id required'),
      override_amount: z.coerce.number().min(0).nullable().optional(),
    })
  ),
});

module.exports = {
  createBillTypeSchema,
  updateBillTypeSchema,
  agreementBillsSchema,
};
