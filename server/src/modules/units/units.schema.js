const { z } = require('zod');

const createUnitSchema = z.object({
  building_id: z.coerce.number().int().positive('Building ID is required'),
  floor_id: z.coerce.number().int().positive('Floor ID is required'),
  unit_no: z.string().min(1, 'Unit number is required').max(20),
  area_sqft: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().int().min(0).optional(),
  base_rent: z.coerce.number().min(0, 'Base rent cannot be negative'),
  status: z.enum(['VACANT', 'MAINTENANCE']).optional().default('VACANT'),
});

const updateUnitSchema = z.object({
  floor_id: z.coerce.number().int().positive().optional(),
  unit_no: z.string().min(1).max(20).optional(),
  area_sqft: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().int().min(0).optional(),
  base_rent: z.coerce.number().min(0).optional(),
  // BR-P2: OCCUPIED cannot be manually assigned; only VACANT or MAINTENANCE
  status: z.enum(['VACANT', 'MAINTENANCE']).optional(),
});

const bulkCreateUnitsSchema = z.object({
  building_id: z.coerce.number().int().positive('Building ID is required'),
  start_floor: z.coerce.number().int().min(1).default(1),
  total_floors: z.coerce.number().int().min(1).max(100),
  units_per_floor: z.coerce.number().int().min(1).max(26),
  naming_pattern: z.enum(['letter', 'numeric']).default('letter'), // 'letter' -> 1A, 1B; 'numeric' -> 101, 102
  base_rent: z.coerce.number().min(0),
  area_sqft: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional().default(2),
  bathrooms: z.coerce.number().int().min(0).optional().default(2),
});

module.exports = {
  createUnitSchema,
  updateUnitSchema,
  bulkCreateUnitsSchema,
};
