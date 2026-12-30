const agreementsService = require('./agreements.service');
const { generateAgreementPdf, generateMoveOutSettlementPdf } = require('../../utils/pdfGenerator');
const { formatEntityId } = require('../../utils/entityId');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function listAgreements(req, res, next) {
  try {
    const result = await agreementsService.getAgreements(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getAgreement(req, res, next) {
  try {
    const agreement = await agreementsService.getAgreementById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: agreement,
    });
  } catch (err) {
    next(err);
  }
}

async function downloadAgreementPdf(req, res, next) {
  try {
    const agreement = await agreementsService.getAgreementForPdf(
      req.params.id,
      req.user.owner_id,
      req.user
    );
    const code = formatEntityId('agreement', agreement.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="Agreement-${code}.pdf"`);
    await generateAgreementPdf(agreement, res);
  } catch (err) {
    next(err);
  }
}

async function downloadSettlementPdf(req, res, next) {
  try {
    const settlement = await agreementsService.getSettlementForPdf(
      req.params.id,
      req.user.owner_id,
      req.user
    );
    const code = formatEntityId('agreement', settlement.agreement_id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="MoveOut-Settlement-${code}.pdf"`);
    await generateMoveOutSettlementPdf(settlement, res);
  } catch (err) {
    next(err);
  }
}

async function moveIn(req, res, next) {
  try {
    const agreement = await agreementsService.moveIn(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Move-in executed successfully: unit is now occupied and agreement is active',
      data: agreement,
    });
  } catch (err) {
    next(err);
  }
}

async function updateAgreement(req, res, next) {
  try {
    const agreement = await agreementsService.updateAgreement(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Agreement terms updated successfully',
      data: agreement,
    });
  } catch (err) {
    next(err);
  }
}

async function getDeposits(req, res, next) {
  try {
    const deposits = await agreementsService.getAgreementDeposits(
      req.params.id,
      req.user.owner_id
    );
    res.status(200).json({
      success: true,
      data: deposits,
    });
  } catch (err) {
    next(err);
  }
}

async function recordDeposit(req, res, next) {
  try {
    const result = await agreementsService.addDepositTransaction(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: `${req.body.kind === 'ADVANCE_RENT' ? 'Advance rent' : 'Security deposit'} ${req.body.txn.toLowerCase()} recorded successfully`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function moveOut(req, res, next) {
  try {
    const result = await agreementsService.moveOut(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Move-out settlement executed successfully for Unit ${result.unit_no}`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function renewAgreement(req, res, next) {
  try {
    const result = await agreementsService.renewAgreement(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Agreement renewed successfully with applied rent increment and preserved deposits',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function checkExpiries(req, res, next) {
  try {
    const result = await agreementsService.checkLeaseExpiries(req.user.owner_id);
    res.status(200).json({
      success: true,
      message: 'Lease expiry and reminder check executed',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteAgreement(req, res, next) {
  try {
    const result = await agreementsService.deleteAgreement(
      req.params.id,
      req.user.owner_id
    );
    const snap = result.deletedRecord || { id: req.params.id };
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'agreement',
      entityId: snap.id,
      entityCode: formatEntityId('agreement', snap.id),
      summary: `agreement ${formatEntityId('agreement', snap.id)} (${snap.tenant_name || 'tenant'} · Unit ${snap.unit_no || snap.unit_id})`,
      snapshot: snap,
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listAgreements,
  getAgreement,
  downloadAgreementPdf,
  downloadSettlementPdf,
  moveIn,
  updateAgreement,
  deleteAgreement,
  getDeposits,
  recordDeposit,
  moveOut,
  renewAgreement,
  checkExpiries,
};

