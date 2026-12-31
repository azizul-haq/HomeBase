const { supabase, supabaseAdmin } = require('../../config/supabase');
const { query } = require('../../config/db');
const { ALLOW_PUBLIC_OWNER_SIGNUP } = require('../../config/env');
const { generateUniqueJoinCode } = require('../../utils/joinCode');
const { uploadFile } = require('../../utils/storage');
const authRepository = require('./auth.repository');
const tenantsRepository = require('../tenants/tenants.repository');
const { AppError } = require('../../middleware/error');

async function registerOwner({ name, email, password, phone }) {
  if (!ALLOW_PUBLIC_OWNER_SIGNUP) {
    throw new AppError(
      'Public owner registration is disabled. Please contact the administrator to set up your workspace.',
      403
    );
  }

  // Check if email already registered in DB
  const existing = await authRepository.findUserByEmail(email);
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  // Create user in Supabase Auth via Admin API
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // auto-confirm for immediate workspace onboarding
    user_metadata: {
      full_name: name,
      phone: phone || null,
      role: 'OWNER',
    },
  });

  if (authError) {
    throw new AppError(authError.message || 'Failed to create authentication credentials', 400);
  }

  const authUser = authData.user;

  // Insert into public.users as OWNER (self is workspace root, owner_id = NULL)
  const dbUser = await authRepository.createUser({
    auth_user_id: authUser.id,
    name,
    email: authUser.email,
    phone: phone || null,
    role: 'OWNER',
    owner_id: null,
  });

  // Provision default 1-year license for dev self-signup
  const workspaceName = `${name}'s Workspace`;
  const joinCode = await generateUniqueJoinCode(query, workspaceName);
  await query(
    `INSERT INTO owner_licenses (owner_id, workspace_name, join_code, billing_cycle, setup_fee_paid, maintenance_fee, status, expires_at, grace_days)
     VALUES ($1, $2, $3, 'YEARLY', 0, 10000, 'ACTIVE', (CURRENT_DATE + INTERVAL '1 year')::date, 7)
     ON CONFLICT (owner_id) DO NOTHING`,
    [dbUser.id, workspaceName, joinCode]
  );

  // Log in to get immediate session tokens
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (loginError) {
    // If signin has an issue, still return created user so client can direct to login
    return {
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone,
        role: dbUser.role,
        owner_id: dbUser.id,
        permissions: [],
      },
      session: null,
    };
  }

  return {
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      owner_id: dbUser.id,
      permissions: [],
    },
    session: loginData.session,
  };
}

async function registerTenant({ name, email, password, phone }) {
  // Check if email already registered in DB
  const existing = await authRepository.findUserByEmail(email);
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  // Create user in Supabase Auth via Admin API with role TENANT
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: name,
      phone: phone || null,
      role: 'TENANT',
    },
  });

  if (authError) {
    throw new AppError(authError.message || 'Failed to create tenant credentials', 400);
  }

  const authUser = authData.user;

  // Insert into public.users as TENANT
  const dbUser = await authRepository.createUser({
    auth_user_id: authUser.id,
    name,
    email: authUser.email,
    phone: phone || null,
    role: 'TENANT',
    owner_id: null,
  });

  // Create initial unverified tenant record
  await query(
    `INSERT INTO tenants (user_id, full_name, phone, email, status, nid_verified)
     VALUES ($1, $2, $3, $4, 'PENDING', FALSE)
     ON CONFLICT (user_id) DO NOTHING`,
    [dbUser.id, name, phone || '', authUser.email]
  );

  // Sign in tenant immediately to return session tokens
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  return {
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      owner_id: null,
      permissions: [],
      tenant_status: 'PENDING',
      nid_verified: false,
      rejection_reason: null,
    },
    session: loginData?.session || null,
  };
}

async function login({ email, password }) {
  // Authenticate against Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.user) {
    throw new AppError('Invalid email or password', 401);
  }

  const authUser = authData.user;

  // Find or link DB user (C1: never auto-provision from client-controllable user_metadata)
  let dbUser = await authRepository.findUserByAuthId(authUser.id);
  if (!dbUser) {
    dbUser = await authRepository.findUserByEmail(authUser.email);
    if (dbUser) {
      dbUser = await authRepository.linkAuthUser(dbUser.id, authUser.id);
    } else {
      throw new AppError(
        'Account is not provisioned in HomeBase. Please contact your property administrator or register properly.',
        401
      );
    }
  }

  if (!dbUser.is_active) {
    throw new AppError('Your account has been deactivated. Please contact your property administrator.', 403);
  }

  let permissions = [];
  if (dbUser.role === 'MANAGER') {
    permissions = await authRepository.getUserPermissions(dbUser.id);
  }

  const resolvedOwnerId = dbUser.role === 'OWNER' ? dbUser.id : dbUser.owner_id;
  let workspaceName = null;
  if (resolvedOwnerId) {
    const licRes = await query(
      `SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
      [resolvedOwnerId]
    );
    workspaceName = licRes.rows[0]?.workspace_name || null;
  }

  let tenantStatus = null;
  let nidVerified = false;
  let rejectionReason = null;
  let photoUrl = null;
  if (dbUser.role === 'TENANT') {
    const tRes = await query(
      `SELECT status, nid_verified, rejection_reason, photo_url FROM tenants WHERE user_id = $1 LIMIT 1`,
      [dbUser.id]
    );
    if (tRes.rows.length > 0) {
      tenantStatus = tRes.rows[0].status;
      nidVerified = tRes.rows[0].nid_verified;
      rejectionReason = tRes.rows[0].rejection_reason;
      photoUrl = tRes.rows[0].photo_url || null;
    } else {
      tenantStatus = 'PENDING';
    }
  }

  return {
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      owner_id: resolvedOwnerId,
      workspace_name: workspaceName,
      permissions,
      tenant_status: tenantStatus,
      nid_verified: nidVerified,
      rejection_reason: rejectionReason,
      photo_url: dbUser.photo_url || photoUrl || null,
    },
    session: authData.session,
  };
}

async function getMe(userId) {
  const dbUser = await authRepository.findUserById(userId);
  if (!dbUser) {
    throw new AppError('User profile not found', 404);
  }

  let permissions = [];
  if (dbUser.role === 'MANAGER') {
    permissions = await authRepository.getUserPermissions(dbUser.id);
  }

  const resolvedOwnerId = dbUser.role === 'OWNER' ? dbUser.id : dbUser.owner_id;
  let workspaceName = null;
  if (resolvedOwnerId) {
    const licRes = await query(
      `SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
      [resolvedOwnerId]
    );
    workspaceName = licRes.rows[0]?.workspace_name || null;
  }

  let tenantStatus = null;
  let nidVerified = false;
  let rejectionReason = null;
  let photoUrl = null;
  if (dbUser.role === 'TENANT') {
    const tRes = await query(
      `SELECT status, nid_verified, rejection_reason, photo_url FROM tenants WHERE user_id = $1 LIMIT 1`,
      [dbUser.id]
    );
    if (tRes.rows.length > 0) {
      tenantStatus = tRes.rows[0].status;
      nidVerified = tRes.rows[0].nid_verified;
      rejectionReason = tRes.rows[0].rejection_reason;
      photoUrl = tRes.rows[0].photo_url || null;
    } else {
      tenantStatus = 'PENDING';
    }
  }

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    phone: dbUser.phone,
    role: dbUser.role,
    owner_id: resolvedOwnerId,
    workspace_name: workspaceName,
    permissions,
    tenant_status: tenantStatus,
    nid_verified: nidVerified,
    rejection_reason: rejectionReason,
    photo_url: dbUser.photo_url || photoUrl || null,
  };
}

async function changePassword(userId, authUserId, { current_password, new_password }) {
  if (!authUserId) {
    throw new AppError('Cannot update password: user is not linked to Supabase Auth', 400);
  }

  const dbUser = await authRepository.findUserById(userId);
  if (!dbUser || !dbUser.email) {
    throw new AppError('User profile not found', 404);
  }

  // M4: Verify current password before updating
  const { data: verifyData, error: verifyError } = await supabase.auth.signInWithPassword({
    email: dbUser.email,
    password: current_password,
  });

  if (verifyError || !verifyData?.user || verifyData.user.id !== authUserId) {
    throw new AppError('Current password is incorrect', 400);
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(authUserId, {
    password: new_password,
  });

  if (error) {
    throw new AppError(error.message || 'Failed to update password', 400);
  }

  return { success: true, message: 'Password updated successfully' };
}

async function getInviteDetails(token) {
  if (!token) {
    throw new AppError('Invitation token is required', 400);
  }
  const invite = await tenantsRepository.findInvitationByToken(token);
  if (!invite) {
    throw new AppError('Invitation not found or link is invalid.', 404);
  }
  if (invite.status !== 'PENDING') {
    throw new AppError('This invitation has already been accepted or is no longer active.', 400);
  }
  if (new Date(invite.expires_at) < new Date()) {
    throw new AppError('This invitation link has expired. Please contact your property administrator for a new invite.', 400);
  }

  return {
    tenant_id: invite.tenant_id,
    email: invite.email,
    tenant_name: invite.tenant_name,
    tenant_phone: invite.tenant_phone,
    permanent_address: invite.permanent_address,
    father_name: invite.father_name,
    occupation: invite.occupation,
    owner_name: invite.owner_name,
    building_name: invite.building_name,
    building_address: invite.building_address,
    unit_no: invite.unit_no,
    monthly_rent: invite.monthly_rent,
    security_deposit: invite.security_deposit,
    expires_at: invite.expires_at,
  };
}

async function acceptTenantInvite({ token, name, password, phone, permanent_address }) {
  if (!token) {
    throw new AppError('Invitation token is required', 400);
  }
  const invite = await tenantsRepository.findInvitationByToken(token);
  if (!invite) {
    throw new AppError('Invitation not found or link is invalid.', 404);
  }
  if (invite.status !== 'PENDING') {
    throw new AppError('This invitation has already been accepted or is no longer active.', 400);
  }
  if (new Date(invite.expires_at) < new Date()) {
    throw new AppError('This invitation link has expired. Please contact your property administrator for a new invite.', 400);
  }

  const finalName = name || invite.tenant_name || 'Resident';
  const finalPhone = phone || invite.tenant_phone || null;
  const finalAddress = permanent_address || invite.permanent_address || null;

  // C2: Verify email does not belong to a protected role or another workspace/tenant
  const existingDbUser = await authRepository.findUserByEmail(invite.email);
  if (existingDbUser) {
    const isProtectedRole = existingDbUser.role !== 'TENANT';
    const isOtherWorkspace =
      existingDbUser.owner_id !== null &&
      existingDbUser.owner_id !== undefined &&
      Number(existingDbUser.owner_id) !== Number(invite.owner_id);
    const isOtherTenant =
      invite.tenant_user_id &&
      Number(invite.tenant_user_id) !== Number(existingDbUser.id);

    if (isProtectedRole || isOtherWorkspace || isOtherTenant) {
      throw new AppError(
        'Cannot accept invite: email belongs to a protected or different workspace account.',
        409
      );
    }
  }

  // Supabase Auth: Check if user exists in auth or create
  let authUserId = null;
  if (existingDbUser && existingDbUser.auth_user_id) {
    // Only update password for the exact same unactivated TENANT user belonging to this owner
    authUserId = existingDbUser.auth_user_id;
    const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(authUserId, {
      password,
      user_metadata: {
        full_name: finalName,
        phone: finalPhone,
        role: 'TENANT',
      },
    });
    if (updErr) {
      throw new AppError(updErr.message || 'Failed to update tenant credentials', 400);
    }
  } else {
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: invite.email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: finalName,
        phone: finalPhone,
        role: 'TENANT',
      },
    });

    if (authError) {
      const errMsg = (authError.message || '').toLowerCase();
      if (errMsg.includes('already registered') || errMsg.includes('already exists')) {
        throw new AppError(
          'Cannot accept invite: this email address is already registered to another account.',
          409
        );
      }
      throw new AppError(authError.message || 'Failed to initialize tenant credentials', 400);
    }
    authUserId = authData.user.id;
  }

  // Find or create in public.users
  let dbUser = existingDbUser;
  if (!dbUser) {
    dbUser = await authRepository.createUser({
      auth_user_id: authUserId,
      name: finalName,
      email: invite.email,
      phone: finalPhone,
      role: 'TENANT',
      owner_id: invite.owner_id,
    });
  } else {
    await authRepository.linkAuthUser(dbUser.id, authUserId);
    await authRepository.updateUser(dbUser.id, {
      name: finalName,
      phone: finalPhone,
      role: 'TENANT',
      owner_id: invite.owner_id,
    });
  }

  // Link tenant record & mark invitation accepted
  await tenantsRepository.acceptInvitation({
    invitationId: invite.id,
    userId: dbUser.id,
    tenantId: invite.tenant_id,
    name: finalName,
    phone: finalPhone,
    permanentAddress: finalAddress,
  });

  // Sign in tenant to return session token
  const { data: loginData } = await supabase.auth.signInWithPassword({
    email: invite.email,
    password,
  });

  const [licRes, tRes] = await Promise.all([
    query(`SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`, [invite.owner_id]),
    query(`SELECT status, nid_verified, rejection_reason, photo_url FROM tenants WHERE user_id = $1 LIMIT 1`, [dbUser.id]),
  ]);
  const workspaceName = licRes.rows[0]?.workspace_name || null;
  const tenantRow = tRes.rows[0] || {};

  return {
    user: {
      id: dbUser.id,
      name: finalName,
      email: invite.email,
      phone: finalPhone,
      role: 'TENANT',
      owner_id: invite.owner_id,
      workspace_name: workspaceName,
      permissions: [],
      tenant_status: tenantRow.status || 'ACTIVE',
      nid_verified: Boolean(tenantRow.nid_verified),
      rejection_reason: tenantRow.rejection_reason || null,
      photo_url: tenantRow.photo_url || null,
    },
    session: loginData?.session || null,
  };
}

async function getProfile(userId) {
  const dbUser = await authRepository.findUserById(userId);
  if (!dbUser) {
    throw new AppError('User profile not found', 404);
  }

  let permissions = [];
  if (dbUser.role === 'MANAGER') {
    permissions = await authRepository.getUserPermissions(dbUser.id);
  }

  const opsOnlyCodes = ['maintenance.manage', 'complaint.manage', 'notice.manage'];
  const roleVariant =
    dbUser.role === 'OWNER'
      ? 'OWNER'
      : dbUser.role === 'MANAGER' &&
          permissions.length > 0 &&
          permissions.every((p) => opsOnlyCodes.includes(p))
        ? 'MAINTENANCE_STAFF'
        : dbUser.role;

  const resolvedOwnerId = dbUser.role === 'OWNER' ? dbUser.id : dbUser.owner_id;
  let workspaceName = null;
  let joinCode = null;
  if (resolvedOwnerId) {
    const licRes = await query(
      `SELECT workspace_name, join_code FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
      [resolvedOwnerId]
    );
    workspaceName = licRes.rows[0]?.workspace_name || null;
    if (dbUser.role === 'OWNER') {
      joinCode = licRes.rows[0]?.join_code || null;
    }
  }

  let tenantPhotoUrl = null;
  if (dbUser.role === 'TENANT') {
    const tRes = await query(`SELECT photo_url FROM tenants WHERE user_id = $1 LIMIT 1`, [dbUser.id]);
    tenantPhotoUrl = tRes.rows[0]?.photo_url || null;
  }

  let stats = {};
  if (resolvedOwnerId && (roleVariant === 'OWNER' || roleVariant === 'MANAGER')) {
    const [bRes, uRes, tRes, extraRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS cnt FROM buildings WHERE owner_id = $1 AND is_active = TRUE`, [resolvedOwnerId]),
      query(`SELECT COUNT(*)::int AS cnt FROM units u JOIN buildings b ON b.id = u.building_id WHERE b.owner_id = $1`, [resolvedOwnerId]),
      query(`SELECT COUNT(*)::int AS cnt FROM tenants WHERE owner_id = $1 AND status = 'ACTIVE'`, [resolvedOwnerId]),
      roleVariant === 'OWNER'
        ? query(`SELECT COUNT(*)::int AS cnt FROM users WHERE owner_id = $1 AND role = 'MANAGER' AND is_active = TRUE`, [resolvedOwnerId])
        : query(
            `SELECT COUNT(*)::int AS cnt FROM maintenance_requests WHERE owner_id = $1 AND status NOT IN ('RESOLVED', 'CLOSED', 'CANCELLED')`,
            [resolvedOwnerId]
          ),
    ]);

    if (roleVariant === 'OWNER') {
      stats = {
        total_buildings: bRes.rows[0]?.cnt || 0,
        total_units: uRes.rows[0]?.cnt || 0,
        active_tenants: tRes.rows[0]?.cnt || 0,
        staff_count: extraRes.rows[0]?.cnt || 0,
      };
    } else {
      stats = {
        total_buildings: bRes.rows[0]?.cnt || 0,
        total_units: uRes.rows[0]?.cnt || 0,
        active_tenants: tRes.rows[0]?.cnt || 0,
        open_maintenance: extraRes.rows[0]?.cnt || 0,
      };
    }
  } else if (resolvedOwnerId && roleVariant === 'MAINTENANCE_STAFF') {
    const [openRes, progRes, resRes, cmpRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS cnt FROM maintenance_requests WHERE owner_id = $1 AND status = 'OPEN'`, [resolvedOwnerId]),
      query(`SELECT COUNT(*)::int AS cnt FROM maintenance_requests WHERE owner_id = $1 AND status IN ('ASSIGNED', 'IN_PROGRESS')`, [resolvedOwnerId]),
      query(`SELECT COUNT(*)::int AS cnt FROM maintenance_requests WHERE owner_id = $1 AND status IN ('RESOLVED', 'CLOSED')`, [resolvedOwnerId]),
      query(`SELECT COUNT(*)::int AS cnt FROM complaints WHERE owner_id = $1 AND status NOT IN ('RESOLVED', 'REJECTED')`, [resolvedOwnerId]),
    ]);
    stats = {
      open_maintenance: openRes.rows[0]?.cnt || 0,
      in_progress_maintenance: progRes.rows[0]?.cnt || 0,
      resolved_maintenance: resRes.rows[0]?.cnt || 0,
      open_complaints: cmpRes.rows[0]?.cnt || 0,
    };
  }

  const activityRes = await query(
    `SELECT id, action, entity, entity_id, details, created_at
     FROM activity_logs
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 5`,
    [dbUser.id]
  );

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    phone: dbUser.phone,
    role: dbUser.role,
    role_variant: roleVariant,
    photo_url: dbUser.photo_url || tenantPhotoUrl || null,
    created_at: dbUser.created_at,
    workspace_name: workspaceName,
    join_code: joinCode,
    permissions,
    stats,
    recent_activity: activityRes.rows,
  };
}

async function updateProfile(userId, { name, phone }) {
  const fields = {};
  if (name !== undefined) fields.name = name;
  if (phone !== undefined) fields.phone = phone === '' ? null : phone;

  const updated = await authRepository.updateUser(userId, fields);
  if (!updated) {
    throw new AppError('User profile not found', 404);
  }

  if (updated.role === 'TENANT' && phone !== undefined && phone !== '') {
    await query(
      `UPDATE tenants SET phone = $1, updated_at = NOW() WHERE user_id = $2`,
      [phone, userId]
    );
  }

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    role: updated.role,
    photo_url: updated.photo_url || null,
    updated_at: updated.updated_at,
  };
}

async function uploadProfilePhoto(userId, file) {
  if (!file) {
    throw new AppError('No image file provided. Please select a JPG, PNG, or WEBP image.', 400);
  }

  const uploadResult = await uploadFile(file, 'profile-photos');
  const updated = await authRepository.updateUser(userId, { photo_url: uploadResult.url });
  if (!updated) {
    throw new AppError('User profile not found', 404);
  }

  if (updated.role === 'TENANT') {
    await query(
      `UPDATE tenants SET photo_url = $1, updated_at = NOW() WHERE user_id = $2`,
      [uploadResult.url, userId]
    );
  }

  return {
    photo_url: uploadResult.url,
    provider: uploadResult.provider,
  };
}

async function forgotPassword({ email }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new AppError('Please enter a valid email address', 400);
  }

  try {
    if (supabase?.auth?.resetPasswordForEmail) {
      const { CLIENT_URL } = require('../../config/env');
      const primaryClientUrl = (CLIENT_URL || 'http://localhost:5173')
        .split(',')[0]
        .trim()
        .replace(/\/$/, '');
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${primaryClientUrl}/login`,
      });
      if (error) {
        console.warn('[Auth] resetPasswordForEmail notice:', error.message);
      }
    }
  } catch (err) {
    console.warn('[Auth] forgotPassword fallback:', err.message);
  }

  return {
    message:
      'If an account exists for that email, a password reset link has been sent. Tenants and staff can also ask their building owner to reset access.',
  };
}

module.exports = {
  registerOwner,
  registerTenant,
  login,
  forgotPassword,
  getMe,
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  changePassword,
  getInviteDetails,
  acceptTenantInvite,
};
