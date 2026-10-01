const { z } = require('zod');

const generateInvoicesSchema = z.object({
  billing_month: z
    .string()
    .regex(/^\d{4}-\d{2}(-\d{2})?$/, 'Billing month must be formatted as YYYY-MM or YYYY-MM-01')
    .optional(),
  building_id: z.coerce.number().int().positive().optional(),
  auto_adjust_advance: z.boolean().default(true).optional(),
});

const updateInvoiceSchema = z.object({
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be formatted as YYYY-MM-DD')
    .optional(),
  discount: z.coerce.number().min(0, 'Discount must be non-negative').optional(),
  notes: z.string().max(500).optional(),
});

const cancelInvoiceSchema = z.object({
  cancelled_reason: z.string().min(3, 'Cancellation reason is required (min 3 chars)').max(255),
});

module.exports = {
  generateInvoicesSchema,
  updateInvoiceSchema,
  cancelInvoiceSchema,
};
