const { z } = require('zod');

// Phone regex for Bangladesh: 01[3-9]XXXXXXXX (11 digits)
const bdPhoneRegex = /^01[3-9]\d{8}$/;

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/\d/, 'Password must contain at least one number'),
  phone: z
    .string()
    .regex(bdPhoneRegex, 'Phone number must be a valid 11-digit BD number (e.g. 01712345678)')
    .optional()
    .or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/\d/, 'Password must contain at least one number'),
});

const acceptTenantInviteSchema = z.object({
  token: z.string().min(1, 'Invitation token is required'),
  name: z.string().min(2, 'Full name must be at least 2 characters').max(120).optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/\d/, 'Password must contain at least one number'),
  phone: z.string().regex(bdPhoneRegex, 'Invalid BD phone format (e.g. 01712345678)').optional().or(z.literal('')),
  permanent_address: z.string().optional().or(z.literal('')),
});

const registerTenantSchema = registerSchema;

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be 100 characters or fewer').optional(),
  phone: z
    .string()
    .trim()
    .regex(bdPhoneRegex, 'Phone number must be a valid 11-digit BD number (e.g. 01712345678)')
    .optional()
    .or(z.literal('')),
});

module.exports = {
  registerSchema,
  registerTenantSchema,
  loginSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  acceptTenantInviteSchema,
  updateProfileSchema,
};
