const { z } = require('zod');

const queryMeterGridSchema = z.object({
  building_id: z.coerce.number().int().positive('Building ID is required'),
  bill_type_id: z.coerce.number().int().positive('Bill Type ID is required'),
  billing_month: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'Month must be in format YYYY-MM or YYYY-MM-01'),
});

const batchSaveReadingsSchema = z.object({
  bill_type_id: z.coerce.number().int().positive('Bill type ID is required'),
  billing_month: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'Billing month must be formatted as YYYY-MM or YYYY-MM-01'),
  readings: z.array(
    z.object({
      unit_id: z.coerce.number().int().positive('Unit ID is required'),
      previous_reading: z.coerce.number().min(0, 'Previous reading cannot be negative'),
      current_reading: z.coerce.number().min(0, 'Current reading cannot be negative'),
      is_meter_reset: z.boolean().default(false).optional(),
    }).refine((r) => r.is_meter_reset || r.current_reading >= r.previous_reading, {
      message: 'Current reading cannot be less than previous reading unless meter reset is flagged',
      path: ['current_reading'],
    })
  ).min(1, 'At least one unit reading must be provided'),
});

module.exports = {
  queryMeterGridSchema,
  batchSaveReadingsSchema,
};
