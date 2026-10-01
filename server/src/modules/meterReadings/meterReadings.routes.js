const { Router } = require('express');
const meterReadingsController = require('./meterReadings.controller');
const { validate, validateQuery } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  queryMeterGridSchema,
  batchSaveReadingsSchema,
} = require('./meterReadings.schema');

const router = Router();

router.use(authenticate);

router.get(
  '/',
  rbac(['meter.enter']),
  validateQuery(queryMeterGridSchema),
  meterReadingsController.getGrid
);

router.post(
  '/',
  rbac(['meter.enter']),
  validate(batchSaveReadingsSchema),
  meterReadingsController.batchSave
);

module.exports = router;
