const { z } = require('zod');

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

const payMockSchema = z.object({
  invoice_id: z.coerce.number().int().positive('Valid invoice ID is required'),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  gateway: z
    .enum(['BKASH', 'NAGAD', 'CARD', 'BANK', 'ONLINE_MOCK'])
    .optional()
    .default('BKASH'),
  reference_no: z.string().trim().max(100).optional().default(''),
  wallet_or_account: z.string().trim().max(60).optional().default(''),
});

const createMaintenanceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Issue title must be at least 3 characters')
    .max(200, 'Issue title is too long'),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().max(80).optional().default('General'),
  priority: z
    .enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .optional()
    .default('MEDIUM'),
  photo_url: z.string().trim().max(1000).nullable().optional(),
});

const createComplaintSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, 'Complaint subject must be at least 3 characters')
    .max(200, 'Complaint subject is too long'),
  description: z
    .string()
    .trim()
    .min(5, 'Please describe the complaint in at least 5 characters')
    .max(2000, 'Description is too long'),
});

const updateProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || BD_PHONE_REGEX.test(v), {
      message: 'Phone must be a valid 11-digit BD number (e.g. 01712345678)',
    })
    .optional(),
  father_name: z.string().trim().max(120).optional(),
  occupation: z.string().trim().max(150).optional(),
  workplace: z.string().trim().max(250).optional(),
  permanent_address: z.string().trim().max(500).optional(),
  emergency_contact_name: z.string().trim().max(120).optional(),
  emergency_contact_phone: z
    .string()
    .trim()
    .refine((v) => v === '' || BD_PHONE_REGEX.test(v), {
      message: 'Emergency contact phone must be a valid 11-digit BD number (e.g. 01712345678)',
    })
    .optional(),
  emergency_contact_relation: z.string().trim().max(80).optional(),
  dmp_registration_data: z.record(z.any()).optional(),
});

const familyMemberSchema = z.object({
  name: z.string().trim().min(2, 'Member name is required').max(120),
  relation: z.string().trim().min(2, 'Relation is required').max(60),
  age: z.union([z.coerce.number().int().min(0).max(120), z.literal(''), z.null()]).optional(),
  occupation: z.string().trim().max(120).optional().default(''),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || BD_PHONE_REGEX.test(v), {
      message: 'Phone must be a valid 11-digit BD number (e.g. 01712345678)',
    })
    .optional()
    .default(''),
  nid_number: z.string().trim().max(40).optional().default(''),
});

module.exports = {
  payMockSchema,
  createMaintenanceSchema,
  createComplaintSchema,
  updateProfileSchema,
  familyMemberSchema,
};
