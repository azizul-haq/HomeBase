const { z } = require('zod');

const createFloorSchema = z.object({
  floor_no: z.number().int().min(0, 'Floor number must be 0 (Ground) or positive'),
  label: z.string().max(40).optional(),
});

const updateFloorSchema = z.object({
  floor_no: z.number().int().min(0).optional(),
  label: z.string().max(40).optional(),
});

module.exports = {
  createFloorSchema,
  updateFloorSchema,
};
