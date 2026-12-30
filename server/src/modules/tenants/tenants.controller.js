const tenantsService = require('./tenants.service');
const { AppError } = require('../../middleware/error');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');
const { formatEntityId } = require('../../utils/entityId');

async function listTenants(req, res, next) {
  try {
    const result = await tenantsService.getTenants(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getTenant(req, res, next) {
  try {
    const tenant = await tenantsService.getTenantById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

async function createTenant(req, res, next) {
  try {
    const tenant = await tenantsService.createTenant(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Tenant registered successfully',
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTenant(req, res, next) {
  try {
    const tenant = await tenantsService.updateTenant(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Tenant details updated successfully',
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyNid(req, res, next) {
  try {
    const tenant = await tenantsService.setNidVerification(
      req.params.id,
      req.user.owner_id,
      req.body.verified,
      req.user.id
    );
    res.status(200).json({
      success: true,
      message: req.body.verified
        ? 'Tenant National ID (NID) verified successfully'
        : 'Tenant NID verification revoked',
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('No document file was uploaded', 400);
    }
    const docType = req.query.type === 'photo' ? 'photo' : 'nid';
    const result = await tenantsService.uploadTenantDocument(
      req.params.id,
      req.user.owner_id,
      req.file,
      docType
    );
    res.status(200).json({
      success: true,
      message: `${docType === 'photo' ? 'Photo' : 'NID Document'} uploaded successfully`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTenant(req, res, next) {
  try {
    const existing = await tenantsService.getTenantById(req.params.id, req.user.owner_id);
    const result = await tenantsService.deleteTenant(req.params.id, req.user.owner_id);
    if (result.deleted) {
      await recordDeletionAudit({
        ownerId: req.user.owner_id,
        actor: req.user,
        actionType: 'DELETE',
        entityType: 'tenant',
        entityId: existing.id,
        entityCode: formatEntityId('tenant', existing.id),
        summary: `tenant "${existing.full_name}" (${existing.phone || 'no phone'})`,
        snapshot: existing,
        ipAddress: extractIp(req),
      });
    }
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

async function addFamilyMember(req, res, next) {
  try {
    const member = await tenantsService.addFamilyMember(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Family member added successfully',
      data: member,
    });
  } catch (err) {
    next(err);
  }
}

async function removeFamilyMember(req, res, next) {
  try {
    const deletedMember = await tenantsService.removeFamilyMember(
      req.params.familyId,
      req.params.id,
      req.user.owner_id
    );
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'tenant_family_member',
      entityId: deletedMember?.id || req.params.familyId,
      entityCode: formatEntityId('tenant', req.params.id),
      summary: `family member "${deletedMember?.name || `#${req.params.familyId}`}" from tenant #${req.params.id}`,
      snapshot: deletedMember || { family_id: req.params.familyId, tenant_id: req.params.id },
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: 'Family member removed successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function inviteTenant(req, res, next) {
  try {
    const result = await tenantsService.inviteTenant(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Invitation generated for ${result.tenant_name}`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function approveTenant(req, res, next) {
  try {
    const tenant = await tenantsService.approveTenant(
      req.params.id,
      req.user.owner_id,
      req.user.id
    );
    res.status(200).json({
      success: true,
      message: `Tenant ${tenant.full_name} verification approved successfully.`,
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

async function rejectTenant(req, res, next) {
  try {
    const tenant = await tenantsService.rejectTenant(
      req.params.id,
      req.user.owner_id,
      req.body.rejection_reason
    );
    res.status(200).json({
      success: true,
      message: `Tenant ${tenant.full_name} application marked as rejected.`,
      data: tenant,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTenants,
  getTenant,
  createTenant,
  updateTenant,
  verifyNid,
  approveTenant,
  rejectTenant,
  uploadDocument,
  deleteTenant,
  addFamilyMember,
  removeFamilyMember,
  inviteTenant,
};
