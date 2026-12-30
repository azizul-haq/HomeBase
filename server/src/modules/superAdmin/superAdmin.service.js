const { supabaseAdmin } = require('../../config/supabase');
const authRepository = require('../auth/auth.repository');
const superAdminRepository = require('./superAdmin.repository');
const { computeLicenseState, invalidateLicenseCache } = require('../../middleware/licenseGuard');
const { sendOwnerWelcomeEmail } = require('../../utils/mailer');
const { CLIENT_URL } = require('../../config/env');
const { AppError } = require('../../middleware/error');
const {
  isValidWorkspaceSlug,
  isReservedWorkspaceSlug,
} = require('../../utils/slugifyWorkspace');
const { query } = require('../../config/db');

async function getOverview() {
  const {
    owners,
    total_maintenance_revenue,
    pending_payments_count,
    pending_inquiries_count,
    platform_buildings,
    platform_units,
    platform_tenants,
    monthly_revenue,
    plan_breakdown,
  } = await superAdminRepository.getOverviewStats();

  let activeCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let suspendedCount = 0;
  let totalSetupRevenue = 0;

  for (const row of owners) {
    totalSetupRevenue += Number(row.setup_fee_paid || 0);
    if (!row.expires_at) continue;

    const state = computeLicenseState({
      status: row.status || 'ACTIVE',
      expires_at: row.expires_at,
      grace_days: row.grace_days ?? 7,
    });

    if (state.effectiveStatus === 'SUSPENDED') {
      suspendedCount++;
    } else if (state.effectiveStatus === 'READ_ONLY') {
      expiredCount++;
    } else {
      activeCount++;
      if (state.daysRemaining <= 15) {
        expiringSoonCount++;
      }
    }
  }

  return {
    total_clients: owners.length,
    active_clients: activeCount,
    expiring_in_15_days: expiringSoonCount,
    expired_clients: expiredCount,
    suspended_clients: suspendedCount,
    pending_payments_count,
    pending_inquiries_count,
    platform_buildings,
    platform_units,
    platform_tenants,
    monthly_revenue,
    plan_breakdown,
    total_setup_revenue: totalSetupRevenue,
    total_maintenance_revenue,
    total_revenue: totalSetupRevenue + total_maintenance_revenue,
  };
}

async function listOwners() {
  const rows = await superAdminRepository.listOwnersWithLicenses();
  return rows.map((row) => {
    let computed = {
      effectiveStatus: row.license_status || 'ACTIVE',
      expiresAt: row.expires_at ? String(row.expires_at).slice(0, 10) : null,
      graceEndAt: null,
      daysRemaining: null,
    };
    if (row.expires_at) {
      computed = computeLicenseState({
        status: row.license_status || 'ACTIVE',
        expires_at: row.expires_at,
        grace_days: row.grace_days ?? 7,
      });
    }
    return {
      ...row,
      effective_status: computed.effectiveStatus,
      days_remaining: computed.daysRemaining,
      grace_end_at: computed.graceEndAt,
    };
  });
}

async function createOwner(payload) {
  const existing = await authRepository.findUserByEmail(payload.email);
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  let explicitSlug = null;
  if (payload.workspace_slug && String(payload.workspace_slug).trim()) {
    const candidate = String(payload.workspace_slug).trim().toLowerCase();
    if (!isValidWorkspaceSlug(candidate)) {
      throw new AppError(
        'Workspace slug must use only lowercase letters, numbers, and hyphens (e.g. subash-villa).',
        400
      );
    }
    if (isReservedWorkspaceSlug(candidate)) {
      throw new AppError(
        `Workspace slug "${candidate}" is reserved. Please choose another URL slug.`,
        400
      );
    }
    const slugConflict = await query(
      `SELECT 1 FROM owner_licenses WHERE LOWER(workspace_slug) = LOWER($1) LIMIT 1`,
      [candidate]
    );
    if (slugConflict.rows.length > 0) {
      throw new AppError(
        `Workspace URL slug "${candidate}" is already in use. Please choose another.`,
        409
      );
    }
    explicitSlug = candidate;
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: payload.email,
    password: payload.password,
    email_confirm: true,
    user_metadata: {
      full_name: payload.name,
      phone: payload.phone || null,
      role: 'OWNER',
    },
  });

  if (authError) {
    throw new AppError(authError.message || 'Failed to create Supabase Auth user', 400);
  }

  const authUserId = authData.user.id;

  // Compute default expires_at if not provided
  let expiresAt = payload.expires_at;
  if (!expiresAt) {
    const d = new Date();
    if (payload.billing_cycle === 'HALF_YEARLY') {
      d.setMonth(d.getMonth() + 6);
    } else {
      d.setFullYear(d.getFullYear() + 1);
    }
    expiresAt = d.toISOString().slice(0, 10);
  }

  try {
    const created = await superAdminRepository.createOwnerAndLicense({
      auth_user_id: authUserId,
      name: payload.name,
      email: authData.user.email,
      phone: payload.phone || null,
      workspace_name: payload.workspace_name || `${payload.name}'s Workspace`,
      workspace_slug: explicitSlug,
      plan_id: payload.plan_id ?? null,
      inquiry_id: payload.inquiry_id ?? null,
      billing_cycle: payload.billing_cycle,
      setup_fee_paid: payload.setup_fee_paid,
      maintenance_fee: payload.maintenance_fee,
      max_units: payload.max_units ?? null,
      max_buildings: payload.max_buildings ?? null,
      expires_at: expiresAt,
      grace_days: payload.grace_days ?? 7,
      notes: payload.notes || null,
    });
    const primaryClientUrl = String(CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');

    // Non-blocking welcome email
    sendOwnerWelcomeEmail({
      to: created.owner.email,
      ownerName: created.owner.name,
      workspaceName: created.license?.workspace_name || `${payload.name}'s Workspace`,
      loginUrl: `${primaryClientUrl}/login`,
      joinCode: created.license?.join_code,
      tempPassword: payload.password,
    }).catch((err) => {
      console.warn('[Mailer] Owner welcome email error:', err.message);
    });

    return created;
  } catch (err) {
    // Rollback Supabase auth user if DB insert fails
    try {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
    } catch (_) {
      // ignore cleanup error
    }
    throw err;
  }
}

async function updateOwnerLicense(ownerId, payload, adminId = null) {
  const updated = await superAdminRepository.updateOwnerLicense(ownerId, payload, adminId);
  if (!updated) {
    throw new AppError('Owner not found', 404);
  }
  invalidateLicenseCache(ownerId);
  return updated;
}

async function listPayments(status) {
  return superAdminRepository.listMaintenancePayments(status || null);
}

async function reviewPayment(paymentId, adminId, payload) {
  const result = await superAdminRepository.reviewMaintenancePayment(paymentId, adminId, payload);
  if (result.notFound) {
    throw new AppError('Maintenance payment record not found', 404);
  }
  if (result.alreadyReviewed) {
    throw new AppError(`Payment has already been ${result.payment.status.toLowerCase()}`, 409);
  }
  if (result.payment?.owner_id) {
    invalidateLicenseCache(result.payment.owner_id);
  }
  return result;
}

async function listPlans() {
  return superAdminRepository.listPlans();
}

async function updatePlan(planId, payload) {
  const updated = await superAdminRepository.updatePlan(planId, payload);
  if (!updated) {
    throw new AppError('Pricing plan not found', 404);
  }
  return updated;
}

async function listInquiries(status) {
  return superAdminRepository.listSetupInquiries(status || null);
}

async function updateInquiry(inquiryId, payload) {
  const updated = await superAdminRepository.updateSetupInquiry(inquiryId, payload);
  if (!updated) {
    throw new AppError('Setup inquiry not found', 404);
  }
  return updated;
}

module.exports = {
  getOverview,
  listOwners,
  createOwner,
  updateOwnerLicense,
  listPayments,
  reviewPayment,
  listPlans,
  updatePlan,
  listInquiries,
  updateInquiry,
};
