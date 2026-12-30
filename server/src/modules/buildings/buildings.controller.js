const buildingsService = require('./buildings.service');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');
const { formatEntityId } = require('../../utils/entityId');

function stripBuildingFinancialsIfNeeded(building, user) {
  if (!building || !user || user.role !== 'MANAGER') return building;
  const perms = user.permissions || [];
  const canSeeFinancials = ['building.manage', 'agreement.manage', 'invoice.manage', 'report.view'].some((p) =>
    perms.includes(p)
  );
  if (canSeeFinancials) return building;
  const { monthly_rent_roll, ...safe } = building;
  return safe;
}

async function listBuildings(req, res, next) {
  try {
    const result = await buildingsService.getBuildings(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data.map((b) => stripBuildingFinancialsIfNeeded(b, req.user)),
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getBuilding(req, res, next) {
  try {
    const building = await buildingsService.getBuildingById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: stripBuildingFinancialsIfNeeded(building, req.user),
    });
  } catch (err) {
    next(err);
  }
}

async function createBuilding(req, res, next) {
  try {
    const building = await buildingsService.createBuilding(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Building created successfully',
      data: building,
    });
  } catch (err) {
    next(err);
  }
}

async function updateBuilding(req, res, next) {
  try {
    const building = await buildingsService.updateBuilding(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Building updated successfully',
      data: building,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteBuilding(req, res, next) {
  try {
    const existing = await buildingsService.getBuildingById(req.params.id, req.user.owner_id);
    await buildingsService.deleteBuilding(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'building',
      entityId: existing.id,
      entityCode: formatEntityId('building', existing.id),
      summary: `building "${existing.name}"`,
      snapshot: existing,
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: 'Building deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBuildings,
  getBuilding,
  createBuilding,
  updateBuilding,
  deleteBuilding,
};
