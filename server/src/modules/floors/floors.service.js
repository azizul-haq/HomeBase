const floorsRepository = require('./floors.repository');
const buildingsRepository = require('../buildings/buildings.repository');
const { AppError } = require('../../middleware/error');

async function getFloorsByBuilding(buildingId, ownerId) {
  const building = await buildingsRepository.findBuildingById(buildingId, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }
  return floorsRepository.listFloorsByBuilding(buildingId, ownerId);
}

async function createFloor(buildingId, ownerId, data) {
  const building = await buildingsRepository.findBuildingById(buildingId, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  // BR-P1: Floor number unique per building
  const existing = await floorsRepository.findFloorByNumber(buildingId, data.floor_no);
  if (existing) {
    throw new AppError(`Floor ${data.floor_no} already exists in this building.`, 409);
  }

  return floorsRepository.createFloor({
    building_id: buildingId,
    floor_no: data.floor_no,
    label: data.label || `Floor ${data.floor_no}`,
  });
}

async function updateFloor(floorId, ownerId, data) {
  const floor = await floorsRepository.findFloorById(floorId, ownerId);
  if (!floor) {
    throw new AppError('Floor not found in your workspace', 404);
  }

  if (data.floor_no !== undefined && data.floor_no !== floor.floor_no) {
    const existing = await floorsRepository.findFloorByNumber(floor.building_id, data.floor_no);
    if (existing && existing.id !== floorId) {
      throw new AppError(`Floor ${data.floor_no} already exists in this building.`, 409);
    }
  }

  return floorsRepository.updateFloor(floorId, ownerId, data);
}

async function deleteFloor(floorId, ownerId) {
  const floor = await floorsRepository.findFloorById(floorId, ownerId);
  if (!floor) {
    throw new AppError('Floor not found in your workspace', 404);
  }

  // BR-P4: Floors with units cannot be deleted
  const unitCount = await floorsRepository.countUnitsOnFloor(floorId);
  if (unitCount > 0) {
    throw new AppError(`Cannot delete floor: it contains ${unitCount} active unit(s).`, 400);
  }

  return floorsRepository.deleteFloor(floorId);
}

module.exports = {
  getFloorsByBuilding,
  createFloor,
  updateFloor,
  deleteFloor,
};
