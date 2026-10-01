const buildingsService = require('./buildings.service');

async function listBuildings(req, res, next) {
  try {
    const result = await buildingsService.getBuildings(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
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
      data: building,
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
    await buildingsService.deleteBuilding(req.params.id, req.user.owner_id);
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
