const floorsService = require('./floors.service');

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
    await floorsService.deleteFloor(req.params.id, req.user.owner_id);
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
