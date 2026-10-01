const invoicesRepo = require('./invoices.repository');
const buildingsRepo = require('../buildings/buildings.repository');
const { AppError } = require('../../middleware/error');

async function getInvoices(ownerId, queryParams) {
  return invoicesRepo.listInvoices(ownerId, queryParams);
}

async function getInvoiceById(id, ownerId) {
  const invoice = await invoicesRepo.findInvoiceById(id, ownerId);
  if (!invoice) {
    throw new AppError('Invoice not found in your workspace', 404);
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
  getInvoiceById,
  generateInvoices,
  cancelInvoice,
  getAgingDues,
  assessLateFees,
  waiveLateFee,
};
