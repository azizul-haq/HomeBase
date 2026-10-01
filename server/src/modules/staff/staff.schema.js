const { z } = require('zod');

const bdPhoneRegex = /^01[3-9]\d{8}$/;

const createStaffSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/\d/, 'Password must contain at least one number'),
  phone: z
    .string()
    .regex(bdPhoneRegex, 'Phone number must be a valid 11-digit BD number')
    .optional()
    .or(z.literal('')),
  permission_codes: z.array(z.string()).optional().default([]),
});

const updateStaffSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120).optional(),
  phone: z
    .string()
    .regex(bdPhoneRegex, 'Phone number must be a valid 11-digit BD number')
    .optional()
    .or(z.literal('')),
});

const updatePermissionsSchema = z.object({
  permission_codes: z.array(z.string()),
});

const updateStatusSchema = z.object({
  is_active: z.boolean(),
});

module.exports = {
  createStaffSchema,
  updateStaffSchema,
  updatePermissionsSchema,
  updateStatusSchema,
};
