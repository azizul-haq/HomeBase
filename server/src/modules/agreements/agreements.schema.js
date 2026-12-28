const { z } = require('zod');

const moveInSchema = z.object({
  unit_id: z.coerce.number().int().positive('Unit ID is required'),
  tenant_id: z.coerce.number().int().positive('Tenant ID is required'),
  start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be formatted as YYYY-MM-DD'),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be formatted as YYYY-MM-DD'),
  monthly_rent: z.coerce.number().positive('Monthly rent must be greater than zero'),
  service_charge: z.coerce.number().min(0).default(0),
  due_day: z.coerce.number().int().min(1).max(28).default(10),
  grace_days: z.coerce.number().int().min(0).default(0),
  late_fee_type: z.enum(['NONE', 'FIXED', 'PERCENT']).default('NONE'),
  late_fee_value: z.coerce.number().min(0).default(0),
  annual_increment_percent: z.coerce.number().min(0).max(100).default(0),
  advance_months: z.coerce.number().int().min(0).default(0),
  security_deposit: z.coerce.number().min(0).default(0),
  bills: z
    .array(
      z.object({
        bill_type_id: z.coerce.number().int().positive(),
        override_amount: z.coerce.number().min(0).optional(),
      })
    )
    .optional()
    .default([]),
}).refine((data) => new Date(data.end_date) > new Date(data.start_date), {
  message: 'Agreement end date must be after start date',
  path: ['end_date'],
});

const updateAgreementSchema = z.object({
  monthly_rent: z.coerce.number().positive().optional(),
  service_charge: z.coerce.number().min(0).optional(),
  due_day: z.coerce.number().int().min(1).max(28).optional(),
  grace_days: z.coerce.number().int().min(0).optional(),
  late_fee_type: z.enum(['NONE', 'FIXED', 'PERCENT']).optional(),
  late_fee_value: z.coerce.number().min(0).optional(),
  annual_increment_percent: z.coerce.number().min(0).max(100).optional(),
});

const depositTxnSchema = z.object({
  kind: z.enum(['ADVANCE_RENT', 'SECURITY'], {
    required_error: 'Deposit kind is required (ADVANCE_RENT or SECURITY)',
  }),
  txn: z.enum(['RECEIVED', 'REFUNDED'], {
    required_error: 'Transaction type must be RECEIVED or REFUNDED',
  }),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  note: z.string().max(255).optional(),
  txn_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Transaction date must be formatted as YYYY-MM-DD')
    .optional(),
});

const moveOutSchema = z.object({
  move_out_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Move-out date must be formatted as YYYY-MM-DD'),
  termination_reason: z
    .string()
    .min(3, 'Termination reason is required (min 3 chars)')
    .max(255),
  damages: z
    .array(
      z.object({
        description: z.string().min(2, 'Damage description is required'),
        amount: z.coerce.number().positive('Damage amount must be greater than zero'),
      })
    )
    .optional()
    .default([]),
  create_make_ready: z.boolean().optional().default(false),
});

const renewAgreementSchema = z.object({
  new_start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be formatted as YYYY-MM-DD')
    .optional(),
  new_end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be formatted as YYYY-MM-DD')
    .optional(),
  monthly_rent: z.coerce.number().positive('Monthly rent must be greater than zero').optional(),
  service_charge: z.coerce.number().min(0).optional(),
  due_day: z.coerce.number().int().min(1).max(28).optional(),
  grace_days: z.coerce.number().int().min(0).optional(),
  late_fee_type: z.enum(['NONE', 'FIXED', 'PERCENT']).optional(),
  late_fee_value: z.coerce.number().min(0).optional(),
  annual_increment_percent: z.coerce.number().min(0).max(100).optional(),
  carry_deposits: z.boolean().optional().default(true),
});

module.exports = {
  moveInSchema,
  updateAgreementSchema,
  depositTxnSchema,
  moveOutSchema,
  renewAgreementSchema,
};

