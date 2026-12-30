const billTypesService = require('./billTypes.service');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function listBillTypes(req, res, next) {
  try {
    const list = await billTypesService.getBillTypes(req.user.owner_id);
    res.status(200).json({
      success: true,
      data: list,
    });
  } catch (err) {
    next(err);
  }
}

async function getBillType(req, res, next) {
  try {
    const item = await billTypesService.getBillTypeById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: item,
    });
  } catch (err) {
    next(err);
  }
}

async function createBillType(req, res, next) {
  try {
    const created = await billTypesService.createBillType(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Utility bill category created successfully',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateBillType(req, res, next) {
  try {
    const updated = await billTypesService.updateBillType(req.params.id, req.user.owner_id, req.body);
    res.status(200).json({
      success: true,
      message: 'Utility bill configuration updated',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteBillType(req, res, next) {
  try {
    const existing = await billTypesService.getBillTypeById(req.params.id, req.user.owner_id);
    await billTypesService.deleteBillType(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'bill_type',
      entityId: existing.id,
      entityCode: `BILL-${String(existing.id).padStart(4, '0')}`,
      summary: `bill type "${existing.name}" (${existing.calc})`,
      snapshot: existing,
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: 'Utility bill category deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function getAgreementBills(req, res, next) {
  try {
    const bills = await billTypesService.getAgreementBills(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: bills,
    });
  } catch (err) {
    next(err);
  }
}

async function updateAgreementBills(req, res, next) {
  try {
    const updated = await billTypesService.updateAgreementBills(
      req.params.id,
      req.user.owner_id,
      req.body.bills || []
    );
    res.status(200).json({
      success: true,
      message: 'Agreement utility bills updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBillTypes,
  getBillType,
  createBillType,
  updateBillType,
  deleteBillType,
  getAgreementBills,
  updateAgreementBills,
};
