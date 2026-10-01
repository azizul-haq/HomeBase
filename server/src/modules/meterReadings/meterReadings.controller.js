const meterReadingsService = require('./meterReadings.service');

async function getGrid(req, res, next) {
  try {
    const { building_id, bill_type_id, billing_month } = req.query;
    const grid = await meterReadingsService.getMeterReadingGrid(
      req.user.owner_id,
      building_id,
      bill_type_id,
      billing_month
    );
    res.status(200).json({
      success: true,
      data: grid,
    });
  } catch (err) {
    next(err);
  }
}

async function batchSave(req, res, next) {
  try {
    const result = await meterReadingsService.batchSaveReadings(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Successfully saved ${result.count} meter reading(s)`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getGrid,
  batchSave,
};
