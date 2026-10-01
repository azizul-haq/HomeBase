const paymentsRepo = require('./payments.repository');
const { AppError } = require('../../middleware/error');

async function getPayments(ownerId, queryParams) {
  return paymentsRepo.listPayments(ownerId, queryParams);
}

async function getPaymentById(id, ownerId) {
  const payment = await paymentsRepo.findPaymentById(id, ownerId);
  if (!payment) {
    throw new AppError('Payment record not found in your workspace', 404);
  }
  return payment;
}

async function recordPayment(ownerId, userId, data) {
  try {
    return await paymentsRepo.recordPayment(ownerId, userId, data);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function collectFifoDues(ownerId, userId, data) {
  try {
    return await paymentsRepo.collectFifoDues(ownerId, userId, data);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function voidPayment(id, ownerId, userId, voidReason) {
  try {
    return await paymentsRepo.voidPayment(id, ownerId, userId, voidReason);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function getMoneyReceipt(id, ownerId) {
  const receipt = await paymentsRepo.getReceiptData(id, ownerId);
  if (!receipt) {
    throw new AppError('Money receipt not found', 404);
  }
  return receipt;
}

module.exports = {
  getPayments,
  getPaymentById,
  recordPayment,
  collectFifoDues,
  voidPayment,
  getMoneyReceipt,
};
