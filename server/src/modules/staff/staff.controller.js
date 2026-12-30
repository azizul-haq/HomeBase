const staffService = require('./staff.service');
const staffRepository = require('./staff.repository');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function getPermissions(req, res, next) {
  try {
    const permissions = await staffService.getPermissions();
    res.status(200).json({
      success: true,
      data: permissions,
    });
  } catch (err) {
    next(err);
  }
}

async function listStaff(req, res, next) {
  try {
    const staff = await staffService.getStaffList(req.user.owner_id);
    res.status(200).json({
      success: true,
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

async function createStaff(req, res, next) {
  try {
    const staff = await staffService.createStaff(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Staff manager created successfully',
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

async function updateStaff(req, res, next) {
  try {
    const staff = await staffService.updateStaff(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Staff profile updated successfully',
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePermissions(req, res, next) {
  try {
    const staff = await staffService.updateStaffPermissions(
      req.params.id,
      req.user.owner_id,
      req.body.permission_codes
    );
    res.status(200).json({
      success: true,
      message: 'Staff permissions updated successfully',
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const staff = await staffService.toggleStaffStatus(
      req.params.id,
      req.user.owner_id,
      req.body.is_active
    );
    res.status(200).json({
      success: true,
      message: `Staff account ${staff.is_active ? 'activated' : 'deactivated'} successfully`,
      data: staff,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteStaff(req, res, next) {
  try {
    const existing = await staffRepository.findStaffById(req.params.id, req.user.owner_id);
    const result = await staffService.deleteStaff(
      req.params.id,
      req.user.owner_id
    );
    if (existing) {
      await recordDeletionAudit({
        ownerId: req.user.owner_id,
        actor: req.user,
        actionType: 'DELETE',
        entityType: 'staff',
        entityId: existing.id,
        entityCode: `STF-${String(existing.id).padStart(3, '0')}`,
        summary: `staff account "${existing.name}" (${existing.email})`,
        snapshot: existing,
        ipAddress: extractIp(req),
      });
    }
    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPermissions,
  listStaff,
  createStaff,
  updateStaff,
  updatePermissions,
  toggleStatus,
  deleteStaff,
};
