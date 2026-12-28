const { z } = require('zod');

const bdPhoneRegex = /^01[3-9]\d{8}$/;
const nidRegex = /^(\d{10}|\d{13}|\d{17})$/;

const familyMemberSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  relation: z.string().max(40).default('Family Member'),
  age: z.coerce.number().int().min(0).max(120).optional(),
  phone: z.string().regex(bdPhoneRegex, 'Invalid BD phone format').optional().or(z.literal('')),
  nid_number: z.string().regex(nidRegex, 'NID must be 10, 13, or 17 digits').optional().or(z.literal('')),
});

const createTenantSchema = z.object({
  full_name: z.string().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z.string().regex(bdPhoneRegex, 'Phone must be a valid 11-digit BD number (e.g. 01712345678)'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  father_name: z.string().max(120).optional().or(z.literal('')),
  occupation: z.string().max(100).optional().or(z.literal('')),
  permanent_address: z.string().optional().or(z.literal('')),
  // BR-T1: Validate 10, 13, or 17 digits
  nid_number: z.string().regex(nidRegex, 'NID must be exactly 10, 13, or 17 digits').optional().or(z.literal('')),
  emergency_contact_name: z.string().max(120).optional().or(z.literal('')),
  emergency_contact_phone: z.string().max(120).optional().or(z.literal('')),
  emergency_contact_relation: z.string().max(120).optional().or(z.literal('')),
  family_members: z.array(familyMemberSchema).optional().default([]),
});

const updateTenantSchema = z.object({
  full_name: z.string().min(2).max(120).optional(),
  phone: z.string().regex(bdPhoneRegex, 'Invalid BD phone').optional(),
  email: z.string().email().optional().or(z.literal('')),
  father_name: z.string().max(120).optional().or(z.literal('')),
  occupation: z.string().max(100).optional().or(z.literal('')),
  permanent_address: z.string().optional().or(z.literal('')),
  nid_number: z.string().regex(nidRegex, 'NID must be 10, 13, or 17 digits').optional().or(z.literal('')),
  emergency_contact_name: z.string().max(120).optional().or(z.literal('')),
  emergency_contact_phone: z.string().max(120).optional().or(z.literal('')),
  emergency_contact_relation: z.string().max(120).optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'FORMER']).optional(),
});

const verifyNidSchema = z.object({
  verified: z.boolean(),
});

const inviteTenantSchema = z.object({
  email: z.string().email('Please provide a valid email address').optional(),
});

module.exports = {
  createTenantSchema,
  updateTenantSchema,
  familyMemberSchema,
  verifyNidSchema,
  inviteTenantSchema,
};
