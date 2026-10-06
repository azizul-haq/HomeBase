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

async function getAvailableBuildings() {
  return portalRepo.getAvailableBuildings();
}

async function getAvailableUnits(buildingId) {
  if (!buildingId) throw new AppError('Building ID is required', 400);
  return portalRepo.getAvailableUnits(buildingId);
}

const { uploadFile } = require('../../utils/storage');

async function getOnboardingStatus(userId) {
  return portalRepo.getTenantOnboardingStatus(userId);
}

async function uploadDocument(userId, file, docType = 'nid') {
  const folder = docType === 'photo' ? 'tenant-photos' : 'tenant-nid';
  const uploadResult = await uploadFile(file, folder);

  const updates = {};
  if (docType === 'photo') {
    updates.photo_url = uploadResult.url;
  } else {
    updates.nid_image_url = uploadResult.url;
  }

  // Update tenant record if one already exists
  await portalRepo.updateTenantDocument(userId, updates);

  return {
    url: uploadResult.url,
    path: uploadResult.path,
    provider: uploadResult.provider,
  };
}

async function submitOnboarding(userId, data) {
  if (!data.full_name || !data.phone) {
    throw new AppError('Full name and phone are required', 400);
  }

  // Verification document (NID / Passport) is strictly required
  let nidImageUrl = data.nid_image_url;
  if (!nidImageUrl) {
    const existing = await portalRepo.getTenantOnboardingStatus(userId);
    if (existing?.nid_image_url) {
      nidImageUrl = existing.nid_image_url;
      data.nid_image_url = existing.nid_image_url;
    }
  }

  if (!nidImageUrl) {
    throw new AppError('Verification document (National ID or Passport) upload is required', 400);
  }

  return portalRepo.submitTenantOnboarding(userId, data);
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
  getAvailableBuildings,
  getAvailableUnits,
  getOnboardingStatus,
  submitOnboarding,
  uploadDocument,
};

