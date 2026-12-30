const operationsRepo = require('./operations.repository');
const { AppError } = require('../../middleware/error');

// Mechanics
async function getMechanics(ownerId, queryParams) {
  return operationsRepo.listMechanics(ownerId, queryParams);
}

async function getMechanicById(id, ownerId) {
  const mechanic = await operationsRepo.findMechanicById(id, ownerId);
  if (!mechanic) throw new AppError('Mechanic not found', 404);
  return mechanic;
}

async function createMechanic(ownerId, data) {
  return operationsRepo.createMechanic(ownerId, data);
}

async function updateMechanic(id, ownerId, data) {
  const updated = await operationsRepo.updateMechanic(id, ownerId, data);
  if (!updated) throw new AppError('Mechanic not found', 404);
  return updated;
}

async function deleteMechanic(id, ownerId) {
  try {
    const deleted = await operationsRepo.deleteMechanic(id, ownerId);
    if (!deleted) throw new AppError('Mechanic not found', 404);
    return deleted;
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

// Maintenance
async function getMaintenance(ownerId, queryParams) {
  return operationsRepo.listMaintenance(ownerId, queryParams);
}

async function getMaintenanceById(id, ownerId) {
  const req = await operationsRepo.findMaintenanceById(id, ownerId);
  if (!req) throw new AppError('Maintenance request not found', 404);
  return req;
}

async function createMaintenance(ownerId, userId, data) {
  return operationsRepo.createMaintenance(ownerId, userId, data);
}

async function assignMechanic(id, ownerId, userId, mechanicId) {
  try {
    return await operationsRepo.assignMechanic(id, ownerId, userId, mechanicId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function updateMaintenanceStatus(id, ownerId, userId, data) {
  try {
    return await operationsRepo.updateMaintenanceStatus(id, ownerId, userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

// Complaints
async function getComplaints(ownerId, queryParams) {
  return operationsRepo.listComplaints(ownerId, queryParams);
}

async function getComplaintById(id, ownerId) {
  const complaint = await operationsRepo.findComplaintById(id, ownerId);
  if (!complaint) throw new AppError('Complaint record not found', 404);
  return complaint;
}

async function createComplaint(ownerId, data) {
  return operationsRepo.createComplaint(ownerId, data);
}

async function respondComplaint(id, ownerId, userId, data) {
  try {
    return await operationsRepo.respondComplaint(id, ownerId, userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

// Notices
async function getNotices(ownerId, queryParams) {
  return operationsRepo.listNotices(ownerId, queryParams);
}

async function getNoticeById(id, ownerId) {
  const notice = await operationsRepo.findNoticeById(id, ownerId);
  if (!notice) throw new AppError('Notice not found', 404);
  return notice;
}

async function createNotice(ownerId, userId, data) {
  return operationsRepo.createNotice(ownerId, userId, data);
}

async function updateNotice(id, ownerId, data) {
  const updated = await operationsRepo.updateNotice(id, ownerId, data);
  if (!updated) throw new AppError('Notice not found', 404);
  return updated;
}

async function deleteNotice(id, ownerId) {
  const deleted = await operationsRepo.deleteNotice(id, ownerId);
  if (!deleted) throw new AppError('Notice not found', 404);
  return deleted;
}

// Activity Logs
async function getActivityLogs(ownerId, queryParams) {
  return operationsRepo.listActivityLogs(ownerId, queryParams);
}

// Deletion & Void Audit Logs (Owner-only)
async function getDeletionAuditLogs(ownerId, queryParams) {
  return operationsRepo.listDeletionAuditLogs(ownerId, queryParams);
}

// Complaint Targets (scoped resident list)
async function getComplaintTargets(ownerId) {
  return operationsRepo.listComplaintTargets(ownerId);
}

module.exports = {
  getMechanics,
  getMechanicById,
  createMechanic,
  updateMechanic,
  deleteMechanic,
  getMaintenance,
  getMaintenanceById,
  createMaintenance,
  assignMechanic,
  updateMaintenanceStatus,
  getComplaints,
  getComplaintById,
  createComplaint,
  respondComplaint,
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  getActivityLogs,
  getDeletionAuditLogs,
  getComplaintTargets,
};
