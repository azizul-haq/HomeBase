const { z } = require('zod');

const updateBrandingSchema = z.object({
  workspace_name: z.string().min(1, 'Workspace name is required').max(150),
  logo_url: z.string().max(1000).optional().nullable().or(z.literal('')),
});

const renewLicenseSchema = z.object({
  billing_cycle: z.enum(['MONTHLY', 'YEARLY']),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  payment_method: z.enum(['BKASH', 'NAGAD', 'BANK', 'CASH']),
  trx_id: z.string().min(3, 'Transaction ID is required').max(100),
  sender_phone: z.string().max(30).optional().nullable().or(z.literal('')),
});

module.exports = {
  updateBrandingSchema,
  renewLicenseSchema,
};
