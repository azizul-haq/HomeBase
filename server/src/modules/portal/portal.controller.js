const portalService = require('./portal.service');

async function getDashboard(req, res, next) {
  try {
    const data = await portalService.getDashboard(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getInvoices(req, res, next) {
  try {
    const data = await portalService.getInvoices(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getPayments(req, res, next) {
  try {
    const data = await portalService.getPayments(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function payMock(req, res, next) {
  try {
    const result = await portalService.payMock(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Online payment processed successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function submitMaintenance(req, res, next) {
  try {
    const item = await portalService.submitMaintenance(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Maintenance ticket submitted to property management',
      data: item,
    });
  } catch (err) {
    next(err);
  }
}

async function submitComplaint(req, res, next) {
  try {
    const item = await portalService.submitComplaint(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Complaint submitted to property management',
      data: item,
    });
  } catch (err) {
    next(err);
  }
}

async function getMaintenance(req, res, next) {
  try {
    const data = await portalService.getMaintenance(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getComplaints(req, res, next) {
  try {
    const data = await portalService.getComplaints(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getInvoices,
  getPayments,
  payMock,
  submitMaintenance,
  submitComplaint,
  getMaintenance,
  getComplaints,
};

