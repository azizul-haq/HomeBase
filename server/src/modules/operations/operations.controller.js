const operationsService = require('./operations.service');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');
const { formatEntityId } = require('../../utils/entityId');

// Mechanics
async function listMechanics(req, res, next) {
  try {
    const list = await operationsService.getMechanics(req.user.owner_id, req.query);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
}

async function getMechanic(req, res, next) {
  try {
    const item = await operationsService.getMechanicById(req.params.id, req.user.owner_id);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

async function createMechanic(req, res, next) {
  try {
    const item = await operationsService.createMechanic(req.user.owner_id, req.body);
    res.status(201).json({ success: true, message: 'Mechanic registered', data: item });
  } catch (err) {
    next(err);
  }
}

async function updateMechanic(req, res, next) {
  try {
    const item = await operationsService.updateMechanic(req.params.id, req.user.owner_id, req.body);
    res.json({ success: true, message: 'Mechanic profile updated', data: item });
  } catch (err) {
    next(err);
  }
}

async function deleteMechanic(req, res, next) {
  try {
    const existing = await operationsService.getMechanicById(req.params.id, req.user.owner_id);
    await operationsService.deleteMechanic(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'mechanic',
      entityId: existing.id,
      entityCode: formatEntityId('mechanic', existing.id),
      summary: `mechanic "${existing.name}" (${existing.skill})`,
      snapshot: existing,
      ipAddress: extractIp(req),
    });
    res.json({ success: true, message: 'Mechanic removed' });
  } catch (err) {
    next(err);
  }
}

// Maintenance
async function listMaintenance(req, res, next) {
  try {
    const result = await operationsService.getMaintenance(req.user.owner_id, req.query);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

async function getMaintenance(req, res, next) {
  try {
    const item = await operationsService.getMaintenanceById(req.params.id, req.user.owner_id);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

async function createMaintenance(req, res, next) {
  try {
    const item = await operationsService.createMaintenance(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({ success: true, message: 'Maintenance ticket created', data: item });
  } catch (err) {
    next(err);
  }
}

async function assignMechanic(req, res, next) {
  try {
    const item = await operationsService.assignMechanic(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body.mechanic_id
    );
    res.json({ success: true, message: 'Mechanic assigned to request', data: item });
  } catch (err) {
    next(err);
  }
}

async function updateMaintenanceStatus(req, res, next) {
  try {
    const item = await operationsService.updateMaintenanceStatus(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.json({ success: true, message: 'Maintenance status updated', data: item });
  } catch (err) {
    next(err);
  }
}

// Complaints
async function listComplaints(req, res, next) {
  try {
    const result = await operationsService.getComplaints(req.user.owner_id, req.query);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

async function getComplaint(req, res, next) {
  try {
    const item = await operationsService.getComplaintById(req.params.id, req.user.owner_id);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

async function createComplaint(req, res, next) {
  try {
    const item = await operationsService.createComplaint(req.user.owner_id, req.body);
    res.status(201).json({ success: true, message: 'Complaint filed', data: item });
  } catch (err) {
    next(err);
  }
}

async function respondComplaint(req, res, next) {
  try {
    const item = await operationsService.respondComplaint(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.json({ success: true, message: 'Complaint response recorded', data: item });
  } catch (err) {
    next(err);
  }
}

// Notices
async function listNotices(req, res, next) {
  try {
    const list = await operationsService.getNotices(req.user.owner_id, req.query);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
}

async function getNotice(req, res, next) {
  try {
    const item = await operationsService.getNoticeById(req.params.id, req.user.owner_id);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

async function createNotice(req, res, next) {
  try {
    const item = await operationsService.createNotice(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({ success: true, message: 'Notice posted', data: item });
  } catch (err) {
    next(err);
  }
}

async function updateNotice(req, res, next) {
  try {
    const item = await operationsService.updateNotice(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.json({ success: true, message: 'Notice updated', data: item });
  } catch (err) {
    next(err);
  }
}

async function deleteNotice(req, res, next) {
  try {
    const existing = await operationsService.getNoticeById(req.params.id, req.user.owner_id);
    await operationsService.deleteNotice(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'notice',
      entityId: existing.id,
      entityCode: formatEntityId('notice', existing.id),
      summary: `notice "${existing.title}"`,
      snapshot: existing,
      ipAddress: extractIp(req),
    });
    res.json({ success: true, message: 'Notice removed' });
  } catch (err) {
    next(err);
  }
}

// Activity Logs
async function listActivityLogs(req, res, next) {
  try {
    const result = await operationsService.getActivityLogs(req.user.owner_id, req.query);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

// Owner-only Deletion & Void Audit Trail
async function listDeletionAuditLogs(req, res, next) {
  try {
    const result = await operationsService.getDeletionAuditLogs(req.user.owner_id, req.query);
    res.json({
      success: true,
      data: result.data,
      meta: result.meta,
      summary: result.summary,
    });
  } catch (err) {
    next(err);
  }
}

// Scoped Complaint Targets (for Maintenance Staff / complaint.manage)
async function listComplaintTargets(req, res, next) {
  try {
    const data = await operationsService.getComplaintTargets(req.user.owner_id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMechanics,
  getMechanic,
  createMechanic,
  updateMechanic,
  deleteMechanic,
  listMaintenance,
  getMaintenance,
  createMaintenance,
  assignMechanic,
  updateMaintenanceStatus,
  listComplaints,
  getComplaint,
  createComplaint,
  respondComplaint,
  listNotices,
  getNotice,
  createNotice,
  updateNotice,
  deleteNotice,
  listActivityLogs,
  listDeletionAuditLogs,
  listComplaintTargets,
};
