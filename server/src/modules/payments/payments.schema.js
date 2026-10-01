const { z } = require('zod');

const recordPaymentSchema = z.object({
  invoice_id: z.coerce.number().int().positive('Invoice ID is required'),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  method: z.enum(['CASH', 'BANK', 'BKASH', 'NAGAD', 'CHEQUE', 'ONLINE_MOCK'], {
    required_error: 'Valid payment method is required',
  }),
  reference_no: z.string().max(80).optional(),
  paid_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD')
    .optional(),
  note: z.string().max(255).optional(),
});

const fifoCollectSchema = z.object({
  tenant_id: z.coerce.number().int().positive('Tenant ID is required'),
  amount: z.coerce.number().positive('Total collection amount must be greater than zero'),
  method: z.enum(['CASH', 'BANK', 'BKASH', 'NAGAD', 'CHEQUE', 'ONLINE_MOCK'], {
    required_error: 'Valid payment method is required',
  }),
  reference_no: z.string().max(80).optional(),
  paid_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD')
    .optional(),
  note: z.string().max(255).optional(),
});

const voidPaymentSchema = z.object({
  void_reason: z
    .string()
    .min(3, 'Void reason is mandatory and must be at least 3 characters')
    .max(255),
});

module.exports = {
  recordPaymentSchema,
  fifoCollectSchema,
  voidPaymentSchema,
};
