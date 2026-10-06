const { supabaseAdmin } = require('../../config/supabase');
const staffRepository = require('./staff.repository');
const authRepository = require('../auth/auth.repository');
const { AppError } = require('../../middleware/error');

async function getPermissions() {
  return staffRepository.getAllPermissions();
}

async function getStaffList(ownerId) {
  return staffRepository.listStaffByOwner(ownerId);
}

async function createStaff(ownerId, { name, email, password, phone, permission_codes = [] }) {
  // Check if email already in use
  const existing = await authRepository.findUserByEmail(email);
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  // Provision user in Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: name,
      phone: phone || null,
      role: 'MANAGER',
      owner_id: ownerId,
    },
  });

  if (authError) {
    throw new AppError(authError.message || 'Failed to create staff login credentials', 400);
  }

  const authUser = authData.user;

  // Insert into public.users table with owner_id set to current Owner
  const staffUser = await staffRepository.createStaffUser({
    auth_user_id: authUser.id,
    owner_id: ownerId,
    name,
    email: authUser.email,
    phone: phone || null,
  });

  // Assign initial permissions
  if (permission_codes && permission_codes.length > 0) {
    await staffRepository.syncStaffPermissions(staffUser.id, permission_codes);
  }

  return staffRepository.findStaffById(staffUser.id, ownerId);
}

async function updateStaff(staffId, ownerId, data) {
  const staff = await staffRepository.findStaffById(staffId, ownerId);
  if (!staff) {
    throw new AppError('Staff member not found in your workspace', 404);
  }

  return staffRepository.updateStaffProfile(staffId, ownerId, data);
}

async function updateStaffPermissions(staffId, ownerId, permissionCodes) {
  const staff = await staffRepository.findStaffById(staffId, ownerId);
  if (!staff) {
    throw new AppError('Staff member not found in your workspace', 404);
  }

  await staffRepository.syncStaffPermissions(staffId, permissionCodes);
  return staffRepository.findStaffById(staffId, ownerId);
}

async function toggleStaffStatus(staffId, ownerId, isActive) {
  const staff = await staffRepository.findStaffById(staffId, ownerId);
  if (!staff) {
    throw new AppError('Staff member not found in your workspace', 404);
  }

  return staffRepository.updateStaffStatus(staffId, ownerId, isActive);
}

async function deleteStaff(staffId, ownerId) {
  const staff = await staffRepository.findStaffById(staffId, ownerId);
  if (!staff) {
    throw new AppError('Staff member not found in your workspace', 404);
  }

  if (staff.auth_user_id) {
    try {
      await supabaseAdmin.auth.admin.deleteUser(staff.auth_user_id);
    } catch (e) {
      console.warn('Could not remove auth user from Supabase:', e.message);
    }
  }

  await staffRepository.deleteStaff(staffId, ownerId);
  return { success: true, message: `Staff member ${staff.name} removed successfully.` };
}

module.exports = {
  getPermissions,
  getStaffList,
  createStaff,
  updateStaff,
  updateStaffPermissions,
  toggleStaffStatus,
  deleteStaff,
};
