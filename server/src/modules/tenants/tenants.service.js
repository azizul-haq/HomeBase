const crypto = require('crypto');
const tenantsRepository = require('./tenants.repository');
const { query } = require('../../config/db');
const { uploadFile } = require('../../utils/storage');
const { sendTenantInviteEmail } = require('../../utils/mailer');
const { CLIENT_URL } = require('../../config/env');
const { AppError } = require('../../middleware/error');

async function getTenants(ownerId, queryParams) {
  return tenantsRepository.listTenants(ownerId, queryParams);
}

async function getTenantById(id, ownerId) {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }
  return tenant;
}

async function createTenant(ownerId, data) {
  // BR-T1: NID number unique per owner
  if (data.nid_number) {
    const existing = await tenantsRepository.findTenantByNID(data.nid_number, ownerId);
    if (existing) {
      throw new AppError(
        `A tenant with National ID (NID) "${data.nid_number}" is already registered in your workspace.`,
        409
      );
    }
  }

  return tenantsRepository.createTenantWithFamily({
    owner_id: ownerId,
    ...data,
  });
}

async function updateTenant(id, ownerId, data) {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  if (data.nid_number && data.nid_number !== tenant.nid_number) {
    const existing = await tenantsRepository.findTenantByNID(data.nid_number, ownerId);
    if (existing && existing.id !== id) {
      throw new AppError(
        `National ID "${data.nid_number}" belongs to another tenant in your workspace.`,
        409
      );
    }
  }

  return tenantsRepository.updateTenant(id, ownerId, data);
}

async function setNidVerification(id, ownerId, verified, verifiedByUserId) {
  // BR-T2: Manual NID verification approval
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  return tenantsRepository.setNidVerification(id, ownerId, verified, verifiedByUserId);
}

async function uploadTenantDocument(id, ownerId, file, docType = 'nid') {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  const folder = docType === 'photo' ? 'tenant-photos' : 'tenant-nid';
  const uploadResult = await uploadFile(file, folder);

  const updates = {};
  if (docType === 'photo') {
    updates.photo_url = uploadResult.url;
  } else {
    updates.nid_image_url = uploadResult.url;
  }

  await tenantsRepository.updateDocumentUrls(id, ownerId, updates);

  return {
    url: uploadResult.url,
    provider: uploadResult.provider,
  };
}

async function deleteTenant(id, ownerId) {
  // BR-T3: Tenant deletion is blocked if agreements exist (marked FORMER)
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  const agreementCount = await tenantsRepository.countAgreementsForTenant(id);
  if (agreementCount > 0) {
    // Soft mark as FORMER
    const updated = await tenantsRepository.markTenantFormer(id, ownerId);
    return {
      deleted: false,
      status: 'FORMER',
      message: `Tenant has ${agreementCount} lease agreement record(s). Retained historical data and updated status to FORMER.`,
      tenant: updated,
    };
  }

  // If completely new without any agreements, hard delete
  await tenantsRepository.deleteTenantHard(id, ownerId);
  return {
    deleted: true,
    message: 'Tenant profile deleted successfully.',
  };
}

async function addFamilyMember(tenantId, ownerId, data) {
  const tenant = await tenantsRepository.findTenantById(tenantId, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }
  return tenantsRepository.addFamilyMember(tenantId, data);
}

async function removeFamilyMember(familyId, tenantId, ownerId) {
  const tenant = await tenantsRepository.findTenantById(tenantId, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }
  const deleted = await tenantsRepository.removeFamilyMember(familyId, tenantId);
  if (!deleted) {
    throw new AppError('Family member not found for this tenant', 404);
  }
  return deleted;
}

async function inviteTenant(id, ownerId, invitedByUserId, data = {}) {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  if (tenant.user_id) {
    throw new AppError(`Tenant ${tenant.full_name} already has an active portal user account.`, 400);
  }

  const email = data.email || tenant.email;
  if (!email) {
    throw new AppError('An email address is required to generate a portal invitation.', 400);
  }

  // C2: Block inviting emails that belong to privileged roles or other workspaces/tenants
  const existingUserRes = await query(
    `SELECT id, role, owner_id, email FROM users WHERE lower(email) = lower($1) LIMIT 1`,
    [email]
  );
  if (existingUserRes.rows.length > 0) {
    const existingUser = existingUserRes.rows[0];
    const isProtectedRole = ['SUPER_ADMIN', 'OWNER', 'MANAGER'].includes(
      String(existingUser.role || '').toUpperCase()
    );
    const isOtherWorkspace =
      existingUser.owner_id !== null &&
      existingUser.owner_id !== undefined &&
      Number(existingUser.owner_id) !== Number(ownerId);
    const isOtherTenant =
      tenant.user_id && Number(tenant.user_id) !== Number(existingUser.id);

    if (isProtectedRole || isOtherWorkspace || isOtherTenant) {
      throw new AppError(
        'This email address is already registered to another HomeBase account and cannot be invited as a tenant.',
        409
      );
    }
  }

  if (data.email && data.email !== tenant.email) {
    await tenantsRepository.updateTenant(id, ownerId, { email: data.email });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const invitation = await tenantsRepository.createOrUpdateInvitation({
    tenant_id: id,
    owner_id: ownerId,
    email,
    token,
    expires_at: expiresAt,
  });

  const primaryClientUrl = String(CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');
  const inviteUrl = `${primaryClientUrl}/invite?token=${token}`;

  // Non-blocking email notification
  query(`SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`, [ownerId])
    .then((licRes) => {
      const workspaceName = licRes.rows[0]?.workspace_name || 'HomeBase';
      const unitLabel = tenant.unit_no
        ? `Unit ${tenant.unit_no}${tenant.building_name ? ` · ${tenant.building_name}` : ''}`
        : tenant.building_name || undefined;
      return sendTenantInviteEmail({
        to: email,
        tenantName: tenant.full_name,
        workspaceName,
        unitLabel,
        inviteUrl,
        expiresAt,
      });
    })
    .catch((err) => {
      console.warn('[Mailer] Tenant invite email error:', err.message);
    });

  return {
    invitation_id: invitation.id,
    tenant_id: tenant.id,
    tenant_name: tenant.full_name,
    email,
    token,
    invite_url: inviteUrl,
    expires_at: expiresAt,
  };
}

async function approveTenant(id, ownerId, approvedByUserId) {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }
  return tenantsRepository.approveTenant(id, ownerId, approvedByUserId);
}

async function rejectTenant(id, ownerId, rejectionReason) {
  const tenant = await tenantsRepository.findTenantById(id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }
  return tenantsRepository.rejectTenant(id, ownerId, rejectionReason);
}

module.exports = {
  getTenants,
  getTenantById,
  createTenant,
  updateTenant,
  setNidVerification,
  approveTenant,
  rejectTenant,
  uploadTenantDocument,
  deleteTenant,
  addFamilyMember,
  removeFamilyMember,
  inviteTenant,
};
