const { z } = require('zod');

const updateBrandingSchema = z.object({
  workspace_name: z.string().min(1, 'Workspace name is required').max(150),
  logo_url: z.string().max(1000).optional().nullable().or(z.literal('')),
});

const updateJoinCodeSchema = z
  .object({
    join_code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => /^[A-Z0-9][A-Z0-9-]{2,18}[A-Z0-9]$/.test(v), {
        message:
          'Join code must be 4–20 characters (uppercase letters, numbers, and hyphens, e.g. HB-AZIZUL)',
      })
      .optional(),
    regenerate: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.join_code || data.regenerate), {
    message: 'Either a custom join_code or regenerate: true is required',
  });

const renewLicenseSchema = z.object({
  billing_cycle: z.enum(['HALF_YEARLY', 'YEARLY']),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  payment_method: z.enum(['BKASH', 'NAGAD', 'BANK', 'CASH']),
  trx_id: z.string().min(3, 'Transaction ID is required').max(100),
  sender_phone: z.string().max(30).optional().nullable().or(z.literal('')),
});

module.exports = {
  updateBrandingSchema,
  updateJoinCodeSchema,
  renewLicenseSchema,
};
