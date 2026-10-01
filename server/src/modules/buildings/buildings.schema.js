const { z } = require('zod');

const createBuildingSchema = z.object({
  name: z.string().min(2, 'Building name must be at least 2 characters').max(120),
  address: z.string().optional().or(z.literal('')),
  division: z.string().optional().or(z.literal('')),
  district: z.string().optional().or(z.literal('')),
  upazila: z.string().optional().or(z.literal('')),
  total_floors: z.number().int().min(1).max(200).optional().default(1),
  is_active: z.boolean().optional().default(true),
});

const updateBuildingSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  address: z.string().optional().or(z.literal('')),
  division: z.string().optional().or(z.literal('')),
  district: z.string().optional().or(z.literal('')),
  upazila: z.string().optional().or(z.literal('')),
  total_floors: z.number().int().min(1).max(200).optional(),
  is_active: z.boolean().optional(),
});

module.exports = {
  createBuildingSchema,
  updateBuildingSchema,
};
