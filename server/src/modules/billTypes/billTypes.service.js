const billTypesRepo = require('./billTypes.repository');
const { AppError } = require('../../middleware/error');

async function getBillTypes(ownerId) {
  return billTypesRepo.listBillTypes(ownerId);
}

async function getBillTypeById(id, ownerId) {
  const billType = await billTypesRepo.findBillTypeById(id, ownerId);
  if (!billType) {
    throw new AppError('Bill type not found', 404);
  }
  return billType;
}

async function createBillType(ownerId, data) {
  const existing = await billTypesRepo.findBillTypeByName(data.name, ownerId);
  if (existing) {
    throw new AppError(`A utility bill type named "${data.name}" already exists`, 409);
  }
  return billTypesRepo.createBillType(ownerId, data);
}

async function updateBillType(id, ownerId, data) {
  const existing = await billTypesRepo.findBillTypeById(id, ownerId);
  if (!existing) {
    throw new AppError('Bill type not found', 404);
  }

  if (data.name && data.name.toLowerCase() !== existing.name.toLowerCase()) {
    const dup = await billTypesRepo.findBillTypeByName(data.name, ownerId);
    if (dup && dup.id !== existing.id) {
      throw new AppError(`A utility bill type named "${data.name}" already exists`, 409);
    }
  }

  // If system bill type, forbid changing name or calc type
  if (existing.is_system) {
    if (data.name && data.name !== existing.name) {
      throw new AppError('Cannot rename pre-seeded system utility bill types', 400);
    }
    if (data.calc && data.calc !== existing.calc) {
      throw new AppError('Cannot change calculation type of system utility bill types', 400);
    }
  }

  return billTypesRepo.updateBillType(id, ownerId, data);
}

async function deleteBillType(id, ownerId) {
  try {
    return await billTypesRepo.deleteBillType(id, ownerId);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function getAgreementBills(agreementId, ownerId) {
  return billTypesRepo.getAgreementBills(agreementId, ownerId);
}

async function updateAgreementBills(agreementId, ownerId, billsList) {
  try {
    return await billTypesRepo.updateAgreementBills(agreementId, ownerId, billsList);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

module.exports = {
  getBillTypes,
  getBillTypeById,
  createBillType,
  updateBillType,
  deleteBillType,
  getAgreementBills,
  updateAgreementBills,
};
