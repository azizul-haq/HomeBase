const buildingsRepository = require('./buildings.repository');
const { query } = require('../../config/db');
const { AppError } = require('../../middleware/error');

async function enforceBuildingCap(ownerId) {
  const licRes = await query(
    `SELECT max_buildings FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
    [ownerId]
  );
  const maxBuildings = licRes.rows[0]?.max_buildings;
  if (maxBuildings === null || maxBuildings === undefined) return;

  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM buildings WHERE owner_id = $1`,
    [ownerId]
  );
  const currentTotal = countRes.rows[0]?.total || 0;
  if (currentTotal >= maxBuildings) {
    throw new AppError(
      `Building limit reached (${currentTotal}/${maxBuildings} buildings used on your current plan). Please upgrade your plan to add more buildings.`,
      403
    );
  }
}

async function getBuildings(ownerId, queryParams) {
  return buildingsRepository.listBuildings(ownerId, queryParams);
}

async function getBuildingById(id, ownerId) {
  const building = await buildingsRepository.findBuildingById(id, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }
  return building;
}

async function createBuilding(ownerId, data) {
  // BR-P1: Building name unique per owner
  const existing = await buildingsRepository.findBuildingByName(data.name, ownerId);
  if (existing) {
    throw new AppError(`A building named "${data.name}" already exists in your workspace.`, 409);
  }

  await enforceBuildingCap(ownerId);

  return buildingsRepository.createBuilding({
    owner_id: ownerId,
    ...data,
  });
}

async function updateBuilding(id, ownerId, data) {
  const building = await buildingsRepository.findBuildingById(id, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  if (data.name && data.name.toLowerCase() !== building.name.toLowerCase()) {
    const existing = await buildingsRepository.findBuildingByName(data.name, ownerId);
    if (existing && existing.id !== id) {
      throw new AppError(`A building named "${data.name}" already exists.`, 409);
    }
  }

  return buildingsRepository.updateBuilding(id, ownerId, data);
}

async function deleteBuilding(id, ownerId) {
  const building = await buildingsRepository.findBuildingById(id, ownerId);
  if (!building) {
    throw new AppError('Building not found in your workspace', 404);
  }

  // BR-P4: Buildings with units cannot be deleted (deactivate instead)
  const unitCount = await buildingsRepository.countUnitsInBuilding(id);
  if (unitCount > 0) {
    throw new AppError(
      `Cannot delete building: it contains ${unitCount} unit(s). Deactivate the building instead.`,
      400
    );
  }

  return buildingsRepository.deleteBuilding(id, ownerId);
}

module.exports = {
  getBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
};
