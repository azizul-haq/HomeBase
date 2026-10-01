const { z } = require('zod');

// Mechanics
const mechanicSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  skill: z.string().trim().min(2, 'Skill is required (e.g. Plumber, Electrician)').max(60),
  phone: z.string().trim().min(5, 'Valid phone number is required').max(20),
  address: z.string().max(255).optional().default(''),
  is_active: z.boolean().optional().default(true),
});

// Maintenance Requests
const maintenanceRequestSchema = z.object({
  building_id: z.coerce.number().int().positive('Building is required'),
  unit_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, 'Title is required').max(150),
  description: z.string().optional().default(''),
  category: z.string().optional().default('General'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
});

const assignMechanicSchema = z.object({
  mechanic_id: z.coerce.number().int().positive('Mechanic ID is required'),
});

const updateMaintenanceStatusSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED']),
  cost: z.coerce.number().min(0).optional(),
  create_expense: z.boolean().optional().default(false),
  expense_category_id: z.coerce.number().int().positive().optional(),
});

// Complaints
const complaintSchema = z.object({
  tenant_id: z.coerce.number().int().positive('Tenant ID is required'),
  subject: z.string().trim().min(3, 'Subject is required').max(150),
  description: z.string().trim().min(5, 'Detailed description is required'),
});

const respondComplaintSchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED', 'REJECTED']),
  response: z.string().trim().min(2, 'Official response is required'),
});

// Notices
const noticeSchema = z.object({
  building_id: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, 'Notice title is required').max(150),
  body: z.string().trim().min(5, 'Notice body content is required'),
  is_pinned: z.boolean().optional().default(false),
  publish_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Publish date format YYYY-MM-DD').optional(),
  expires_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expires date format YYYY-MM-DD').nullable().optional(),
});

module.exports = {
  mechanicSchema,
  maintenanceRequestSchema,
  assignMechanicSchema,
  updateMaintenanceStatusSchema,
  complaintSchema,
  respondComplaintSchema,
  noticeSchema,
};
