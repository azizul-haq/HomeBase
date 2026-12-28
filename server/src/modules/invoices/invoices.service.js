const invoicesRepo = require('./invoices.repository');
const buildingsRepo = require('../buildings/buildings.repository');
const { query } = require('../../config/db');
const { AppError } = require('../../middleware/error');

async function getInvoices(ownerId, queryParams) {
  return invoicesRepo.listInvoices(ownerId, queryParams);
}

async function precheckInvoices(ownerId, queryParams = {}) {
  return invoicesRepo.precheckMissingMeters(
    ownerId,
    queryParams.billing_month,
    queryParams.building_id || null
  );
}

async function getInvoiceById(id, ownerId, user = null) {
  const invoice = await invoicesRepo.findInvoiceById(id, ownerId);
  if (!invoice) {
    throw new AppError('Invoice not found in your workspace', 404);
  }
  if (user && user.role === 'TENANT') {
    const tRes = await query(`SELECT id FROM tenants WHERE user_id = $1 LIMIT 1`, [user.id]);
    const tenantId = tRes.rows[0]?.id;
    if (!tenantId || Number(invoice.tenant_id) !== Number(tenantId)) {
      throw new AppError('Forbidden: You can only view your own invoices', 403);
    }
  }
  return invoice;
}

async function generateInvoices(ownerId, userId, options) {
  if (options.building_id) {
    const building = await buildingsRepo.findBuildingById(options.building_id, ownerId);
    if (!building) {
      throw new AppError('Building not found in your workspace', 404);
    }
  }

  try {
    return await invoicesRepo.generateMonthlyInvoices(ownerId, userId, options);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function cancelInvoice(id, ownerId, userId, reason) {
  try {
    return await invoicesRepo.cancelInvoice(id, ownerId, userId, reason);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function getAgingDues(ownerId, queryParams) {
  return invoicesRepo.getAgingDues(ownerId, queryParams);
}

async function assessLateFees(ownerId) {
  try {
    return await invoicesRepo.assessLateFees(ownerId);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function waiveLateFee(id, ownerId, userId, reason) {
  try {
    return await invoicesRepo.waiveLateFee(id, ownerId, userId, reason);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

module.exports = {
  getInvoices,
  precheckInvoices,
  getInvoiceById,
  generateInvoices,
  cancelInvoice,
  getAgingDues,
  assessLateFees,
  waiveLateFee,
};
