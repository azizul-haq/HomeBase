const unitsRepository = require('./units.repository');
const buildingsRepository = require('../buildings/buildings.repository');
const floorsRepository = require('../floors/floors.repository');
const { AppError } = require('../../middleware/error');

async function getUnits(ownerId, queryParams) {
  return unitsRepository.listUnits(ownerId, queryParams);
}

async function getUnitById(id, ownerId) {
  const unit = await unitsRepository.findUnitById(id, ownerId);
  if (!unit) {
    throw new AppError('Unit not found in your workspace', 404);
  }
  return unit;
}

async function createUnit(ownerId, data) {
  // Verify building belongs to owner
  const building = await buildingsRepository.findBuildingById(data.building_id, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  // Verify floor belongs to building
  const floor = await floorsRepository.findFloorById(data.floor_id, ownerId);
  if (!floor || floor.building_id !== building.id) {
    throw new AppError('Floor does not belong to the selected building', 400);
  }

  // BR-P1: Unit number unique per building
  const existing = await unitsRepository.findUnitByNo(data.building_id, data.unit_no);
  if (existing) {
    throw new AppError(`Unit "${data.unit_no}" already exists in this building.`, 409);
  }

  return unitsRepository.createUnit(data);
}

async function bulkCreateUnits(ownerId, data) {
  // BR-P5: Bulk unit creation in single transaction
  const building = await buildingsRepository.findBuildingById(data.building_id, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  const created = await unitsRepository.bulkCreateUnits(data);
  return {
    count: created.length,
    units: created,
  };
}

async function updateUnit(id, ownerId, data) {
  const unit = await unitsRepository.findUnitById(id, ownerId);
  if (!unit) {
    throw new AppError('Unit not found in your workspace', 404);
  }

  // BR-P2: Unit cannot be manually set to OCCUPIED
  if (data.status === 'OCCUPIED' && unit.status !== 'OCCUPIED') {
    throw new AppError(
      'Status OCCUPIED cannot be set manually. It is automatically assigned through the Move-In process.',
      422
    );
  }

  // If unit_no changed, check uniqueness
  if (data.unit_no && data.unit_no.toLowerCase() !== unit.unit_no.toLowerCase()) {
    const existing = await unitsRepository.findUnitByNo(unit.building_id, data.unit_no);
    if (existing && existing.id !== id) {
      throw new AppError(`Unit "${data.unit_no}" already exists in this building.`, 409);
    }
  }

  return unitsRepository.updateUnit(id, ownerId, data);
}

async function deleteUnit(id, ownerId) {
  const unit = await unitsRepository.findUnitById(id, ownerId);
  if (!unit) {
    throw new AppError('Unit not found in your workspace', 404);
  }

  // BR-P4: A unit with active agreement or unpaid invoices cannot be deleted
  const check = await unitsRepository.hasActiveAgreementOrUnpaidInvoices(id);
  if (check.blocked) {
    throw new AppError(`Cannot delete unit: ${check.reason}`, 400);
  }

  return unitsRepository.deleteUnit(id);
}

async function getVacantUnitsReport(ownerId) {
  // BR-P6: Vacant tracking
  const summary = await unitsRepository.getVacantUnitsSummary(ownerId);
  return summary;
}

module.exports = {
  getUnits,
  getUnitById,
  createUnit,
  bulkCreateUnits,
  updateUnit,
  deleteUnit,
  getVacantUnitsReport,
};
