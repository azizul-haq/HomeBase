const licenseRepository = require('./license.repository');
const { computeLicenseState, invalidateLicenseCache } = require('../../middleware/licenseGuard');
const { AppError } = require('../../middleware/error');

async function getMyLicense(ownerId) {
  const [license, unitsUsed, payments] = await Promise.all([
    licenseRepository.getLicenseByOwnerId(ownerId),
    licenseRepository.countUnitsByOwnerId(ownerId),
    licenseRepository.listPaymentsByOwnerId(ownerId),
  ]);

  if (!license) {
    return {
      license: {
        owner_id: ownerId,
        workspace_name: 'My Workspace',
        logo_url: null,
        billing_cycle: 'YEARLY',
        maintenance_fee: 10000,
        max_units: null,
        status: 'ACTIVE',
        effective_status: 'ACTIVE',
        expires_at: null,
        grace_days: 7,
        days_remaining: null,
      },
      usage: {
        units_used: unitsUsed,
        max_units: null,
      },
      payments,
    };
  }

  const state = computeLicenseState(license);

  return {
    license: {
      ...license,
      effective_status: state.effectiveStatus,
      expires_at: state.expiresAt,
      grace_end_at: state.graceEndAt,
      days_remaining: state.daysRemaining,
    },
    usage: {
      units_used: unitsUsed,
      max_units: license.max_units,
    },
    payments,
  };
}

async function updateBranding(ownerId, payload) {
  const updated = await licenseRepository.updateBranding(ownerId, payload);
  if (!updated) {
    throw new AppError('License record not found for your workspace', 404);
  }
  invalidateLicenseCache(ownerId);
  return updated;
}

async function submitRenewal(ownerId, payload) {
  const payment = await licenseRepository.createRenewalPayment(ownerId, payload);
  return payment;
}

module.exports = {
  getMyLicense,
  updateBranding,
  submitRenewal,
};
