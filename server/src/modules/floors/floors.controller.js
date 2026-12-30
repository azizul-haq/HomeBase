const floorsService = require('./floors.service');
const floorsRepository = require('./floors.repository');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function listFloors(req, res, next) {
  try {
    const floors = await floorsService.getFloorsByBuilding(req.params.buildingId, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: floors,
    });
  } catch (err) {
    next(err);
  }
}

async function createFloor(req, res, next) {
  try {
    const floor = await floorsService.createFloor(
      req.params.buildingId,
      req.user.owner_id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Floor created successfully',
      data: floor,
    });
  } catch (err) {
    next(err);
  }
}

async function updateFloor(req, res, next) {
  try {
    const floor = await floorsService.updateFloor(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Floor updated successfully',
      data: floor,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteFloor(req, res, next) {
  try {
    const existing = await floorsRepository.findFloorById(req.params.id, req.user.owner_id);
    await floorsService.deleteFloor(req.params.id, req.user.owner_id);
    if (existing) {
      await recordDeletionAudit({
        ownerId: req.user.owner_id,
        actor: req.user,
        actionType: 'DELETE',
        entityType: 'floor',
        entityId: existing.id,
        entityCode: `FLR-${String(existing.id).padStart(4, '0')}`,
        summary: `floor ${existing.label || `Floor ${existing.floor_no}`} (Building #${existing.building_id})`,
        snapshot: existing,
        ipAddress: extractIp(req),
      });
    }
    res.status(200).json({
      success: true,
      message: 'Floor deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listFloors,
  createFloor,
  updateFloor,
  deleteFloor,
};
