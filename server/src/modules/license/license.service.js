const licenseRepository = require('./license.repository');
const { query } = require('../../config/db');
const { generateUniqueJoinCode, normalizeJoinCode } = require('../../utils/joinCode');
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
        join_code: null,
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
      half_yearly_fee:
        license.half_yearly_fee !== null && license.half_yearly_fee !== undefined
          ? Number(license.half_yearly_fee)
          : null,
      yearly_fee:
        license.yearly_fee !== null && license.yearly_fee !== undefined
          ? Number(license.yearly_fee)
          : null,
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

async function updateJoinCode(ownerId, { join_code, regenerate } = {}) {
  const license = await licenseRepository.getLicenseByOwnerId(ownerId);
  if (!license) {
    throw new AppError('License record not found for your workspace', 404);
  }

  let nextCode;
  if (regenerate && !join_code) {
    nextCode = await generateUniqueJoinCode(query, license.workspace_name, {
      forceRandomSuffix: true,
    });
  } else {
    nextCode = normalizeJoinCode(join_code);
    const conflict = await licenseRepository.findLicenseByJoinCode(nextCode, ownerId);
    if (conflict) {
      throw new AppError(
        'This Join Code is already in use by another workspace. Please choose a different code.',
        409
      );
    }
  }

  const updated = await licenseRepository.updateJoinCode(ownerId, nextCode);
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
  updateJoinCode,
  submitRenewal,
};
