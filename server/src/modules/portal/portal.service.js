const portalRepo = require('./portal.repository');
const { AppError } = require('../../middleware/error');

async function getDashboard(userId) {
  try {
    return await portalRepo.getTenantDashboard(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getInvoices(userId) {
  try {
    return await portalRepo.getTenantInvoices(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getPayments(userId) {
  try {
    return await portalRepo.getTenantPayments(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function payMock(userId, data) {
  try {
    return await portalRepo.processOnlineMockPayment(userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function submitMaintenance(userId, data) {
  try {
    return await portalRepo.createTenantMaintenance(userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getMaintenance(userId) {
  try {
    return await portalRepo.getTenantMaintenance(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function submitComplaint(userId, data) {
  try {
    return await portalRepo.createTenantComplaint(userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getComplaints(userId) {
  try {
    return await portalRepo.getTenantComplaints(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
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

