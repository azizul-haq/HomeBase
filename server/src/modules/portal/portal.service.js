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

async function getLeaseDetails(userId) {
  try {
    return await portalRepo.getTenantLeaseDetails(userId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getMeterReadings(userId) {
  try {
    return await portalRepo.getTenantMeterReadings(userId);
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

async function getAvailableBuildings(joinCode) {
  const normalized = String(joinCode || '').trim().toUpperCase();
  if (!normalized) {
    throw new AppError('Please enter a Workspace Join Code from your landlord.', 400);
  }
  const result = await portalRepo.getAvailableBuildingsByJoinCode(normalized);
  if (!result) {
    throw new AppError(
      'No property found for that Join Code. Please double-check the code from your landlord.',
      404
    );
  }
  return result;
}

async function getAvailableUnits(buildingId, joinCode) {
  if (!buildingId) throw new AppError('Building ID is required', 400);
  const normalized = String(joinCode || '').trim().toUpperCase();
  if (!normalized) {
    throw new AppError('Workspace Join Code is required to load available units.', 400);
  }
  const units = await portalRepo.getAvailableUnits(buildingId, normalized);
  if (units === null) {
    throw new AppError(
      'No matching active property found for that Join Code and building.',
      404
    );
  }
  return units;
}

const { uploadFile } = require('../../utils/storage');

async function getOnboardingStatus(userId) {
  return portalRepo.getTenantOnboardingStatus(userId);
}

async function uploadDocument(userId, file, docType = 'nid') {
  if (docType === 'nid') {
    const existing = await portalRepo.getTenantOnboardingStatus(userId);
    if (existing && (existing.status === 'ACTIVE' || existing.nid_verified === true)) {
      throw new AppError(
        'Your identity document is already verified and locked.',
        400
      );
    }
  }

  const folderMap = {
    photo: 'tenant-photos',
    maintenance: 'maintenance-photos',
    nid: 'tenant-nid',
  };
  const folder = folderMap[docType] || 'tenant-nid';
  const uploadResult = await uploadFile(file, folder);

  if (docType === 'photo' || docType === 'nid') {
    const updates = {};
    if (docType === 'photo') {
      updates.photo_url = uploadResult.url;
    } else {
      updates.nid_image_url = uploadResult.url;
    }
    // Update tenant record if one already exists
    await portalRepo.updateTenantDocument(userId, updates);
  }

  return {
    url: uploadResult.url,
    path: uploadResult.path,
    provider: uploadResult.provider,
  };
}

async function submitOnboarding(userId, data) {
  // Check early so verified tenants get a clear 400 before validation/mutation
  const existing = await portalRepo.getTenantOnboardingStatus(userId);
  if (existing && (existing.status === 'ACTIVE' || existing.nid_verified === true)) {
    throw new AppError(
      'Your residency profile is already verified. Use the profile update option to edit contact details.',
      400
    );
  }

  if (!data.full_name || !data.phone) {
    throw new AppError('Full name and phone are required', 400);
  }

  const normalizedJoinCode = String(data.join_code || '').trim().toUpperCase();
  if (!normalizedJoinCode) {
    throw new AppError('Workspace Join Code is required to submit an onboarding application.', 400);
  }
  data.join_code = normalizedJoinCode;

  // Verification document (NID / Passport) is strictly required
  let nidImageUrl = data.nid_image_url;
  if (!nidImageUrl && existing?.nid_image_url) {
    nidImageUrl = existing.nid_image_url;
    data.nid_image_url = existing.nid_image_url;
  }

  if (!nidImageUrl) {
    throw new AppError('Verification document (National ID or Passport) upload is required', 400);
  }

  try {
    return await portalRepo.submitTenantOnboarding(userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function updateProfile(userId, data) {
  if (data.phone !== undefined && String(data.phone).trim() === '') {
    throw new AppError('Phone number cannot be empty', 400);
  }
  try {
    const safePayload = {
      phone: data.phone !== undefined ? String(data.phone).trim() : undefined,
      father_name: data.father_name,
      occupation: data.occupation,
      workplace: data.workplace,
      permanent_address: data.permanent_address,
      emergency_contact_name: data.emergency_contact_name,
      emergency_contact_phone: data.emergency_contact_phone,
      emergency_contact_relation: data.emergency_contact_relation,
      dmp_registration_data: data.dmp_registration_data,
    };
    return await portalRepo.updateTenantProfile(userId, safePayload);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function getFamilyMembers(userId) {
  return portalRepo.getTenantFamilyMembers(userId);
}

async function addFamilyMember(userId, data) {
  try {
    return await portalRepo.addTenantFamilyMember(userId, data);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

async function removeFamilyMember(userId, familyId) {
  try {
    return await portalRepo.removeTenantFamilyMember(userId, familyId);
  } catch (err) {
    if (err.statusCode) throw new AppError(err.message, err.statusCode);
    throw err;
  }
}

module.exports = {
  getDashboard,
  getInvoices,
  getPayments,
  getLeaseDetails,
  getMeterReadings,
  payMock,
  submitMaintenance,
  submitComplaint,
  getMaintenance,
  getComplaints,
  getAvailableBuildings,
  getAvailableUnits,
  getOnboardingStatus,
  submitOnboarding,
  updateProfile,
  uploadDocument,
  getFamilyMembers,
  addFamilyMember,
  removeFamilyMember,
};

