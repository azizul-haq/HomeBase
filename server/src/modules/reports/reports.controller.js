const reportsService = require('./reports.service');

async function getOverview(req, res, next) {
  try {
    const data = await reportsService.getOverview(req.user.owner_id, req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getSummary(req, res, next) {
  try {
    const data = await reportsService.getSummary(req.user.owner_id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getCharts(req, res, next) {
  try {
    const data = await reportsService.getCharts(req.user.owner_id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMonthlyCollection(req, res, next) {
  try {
    const result = await reportsService.getMonthlyCollection(req.user.owner_id, req.query);
    if (result.isCsv) {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      return res.send(result.data);
    }
    res.json({ success: true, data: result.data });
  } catch (err) {
    next(err);
  }
}

async function getDueReport(req, res, next) {
  try {
    const result = await reportsService.getDueReport(req.user.owner_id, req.query);
    if (result.isCsv) {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      return res.send(result.data);
    }
    res.json({ success: true, data: result.data });
  } catch (err) {
    next(err);
  }
}

async function getProfitLoss(req, res, next) {
  try {
    const data = await reportsService.getProfitLoss(req.user.owner_id, req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  getSummary,
  getCharts,
  getMonthlyCollection,
  getDueReport,
  getProfitLoss,
};
