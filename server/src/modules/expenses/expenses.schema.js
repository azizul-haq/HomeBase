const { z } = require('zod');
const { getDhakaTodayStr } = require('../../utils/dateDhaka');

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(60),
});

const createExpenseSchema = z.object({
  category_id: z.coerce.number().int().positive('Category ID is required'),
  building_id: z.coerce.number().int().positive().nullable().optional(),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  expense_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expense date must be in YYYY-MM-DD format')
    .refine((val) => {
      const today = getDhakaTodayStr();
      return val <= today;
    }, {
      message: 'Expense date cannot be in the future (must be today or earlier)',
    }),
  description: z.string().max(255).optional().default(''),
  paid_to: z.string().max(120).optional().default(''),
  maintenance_request_id: z.coerce.number().int().positive().nullable().optional(),
});

const updateExpenseSchema = z.object({
  category_id: z.coerce.number().int().positive().optional(),
  building_id: z.coerce.number().int().positive().nullable().optional(),
  amount: z.coerce.number().positive().optional(),
  expense_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expense date must be in YYYY-MM-DD format')
    .refine((val) => {
      const today = getDhakaTodayStr();
      return val <= today;
    }, {
      message: 'Expense date cannot be in the future (must be today or earlier)',
    })
    .optional(),
  description: z.string().max(255).optional(),
  paid_to: z.string().max(120).optional(),
});

module.exports = {
  categorySchema,
  createExpenseSchema,
  updateExpenseSchema,
};
