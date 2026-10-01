const meterReadingsRepo = require('./meterReadings.repository');
const buildingsRepo = require('../buildings/buildings.repository');
const billTypesRepo = require('../billTypes/billTypes.repository');
const { AppError } = require('../../middleware/error');

async function getMeterReadingGrid(ownerId, buildingId, billTypeId, monthStr) {
  // Validate building
  const building = await buildingsRepo.findBuildingById(buildingId, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  // Validate bill type
  const billType = await billTypesRepo.findBillTypeById(billTypeId, ownerId);
  if (!billType) {
    throw new AppError('Utility bill type not found', 404);
  }

  if (billType.calc !== 'METERED') {
    throw new AppError(`Bill type "${billType.name}" is ${billType.calc}, not METERED`, 400);
  }

  return meterReadingsRepo.getMeterReadingGrid(ownerId, buildingId, billTypeId, monthStr);
}

async function batchSaveReadings(ownerId, userId, data) {
  const { bill_type_id, billing_month, readings } = data;

  try {
    const saved = await meterReadingsRepo.batchUpsertReadings(
      ownerId,
      userId,
      bill_type_id,
      billing_month,
      readings
    );
    return {
      count: saved.length,
      readings: saved,
    };
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

module.exports = {
  getMeterReadingGrid,
  batchSaveReadings,
};
