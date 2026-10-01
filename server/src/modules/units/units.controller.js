const unitsService = require('./units.service');

async function listUnits(req, res, next) {
  try {
    const result = await unitsService.getUnits(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getUnit(req, res, next) {
  try {
    const unit = await unitsService.getUnitById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: unit,
    });
  } catch (err) {
    next(err);
  }
}

async function createUnit(req, res, next) {
  try {
    const unit = await unitsService.createUnit(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Unit created successfully',
      data: unit,
    });
  } catch (err) {
    next(err);
  }
}

async function bulkCreateUnits(req, res, next) {
  try {
    const result = await unitsService.bulkCreateUnits(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: `Successfully generated ${result.count} units in one atomic operation`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function updateUnit(req, res, next) {
  try {
    const unit = await unitsService.updateUnit(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Unit updated successfully',
      data: unit,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteUnit(req, res, next) {
  try {
    await unitsService.deleteUnit(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      message: 'Unit deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function getVacantSummary(req, res, next) {
  try {
    const summary = await unitsService.getVacantUnitsReport(req.user.owner_id);
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUnits,
  getUnit,
  createUnit,
  bulkCreateUnits,
  updateUnit,
  deleteUnit,
  getVacantSummary,
};
