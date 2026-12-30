const paymentsService = require('./payments.service');
const { generateReceiptPdf } = require('../../utils/pdfGenerator');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function listPayments(req, res, next) {
  try {
    const result = await paymentsService.getPayments(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getPayment(req, res, next) {
  try {
    const payment = await paymentsService.getPaymentById(req.params.id, req.user.owner_id);
    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (err) {
    next(err);
  }
}

async function recordPayment(req, res, next) {
  try {
    const payment = await paymentsService.recordPayment(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: `Payment receipt ${payment.receipt_no} recorded successfully`,
      data: payment,
    });
  } catch (err) {
    next(err);
  }
}

async function collectFifo(req, res, next) {
  try {
    const result = await paymentsService.collectFifoDues(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Successfully collected ৳ ${result.total_collected.toFixed(2)} and settled across ${result.allocations.length} invoice(s)`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function voidPayment(req, res, next) {
  try {
    const preVoid = await paymentsService.getPaymentById(req.params.id, req.user.owner_id);
    const payment = await paymentsService.voidPayment(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body.void_reason
    );
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'VOID',
      entityType: 'payment',
      entityId: payment.id,
      entityCode: payment.receipt_no,
      summary: `payment receipt ${payment.receipt_no} (BDT ${payment.amount}) — reason: ${req.body.void_reason || 'N/A'}`,
      snapshot: preVoid,
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: `Payment receipt ${payment.receipt_no} voided successfully and invoice balance restored`,
      data: payment,
    });
  } catch (err) {
    next(err);
  }
}

async function getMoneyReceipt(req, res, next) {
  try {
    const receipt = await paymentsService.getMoneyReceipt(req.params.id, req.user.owner_id, req.user);
    res.status(200).json({
      success: true,
      data: receipt,
    });
  } catch (err) {
    next(err);
  }
}

async function downloadReceiptPdf(req, res, next) {
  try {
    const receipt = await paymentsService.getMoneyReceipt(req.params.id, req.user.owner_id, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Receipt-${receipt.receipt_no}.pdf"`
    );
    await generateReceiptPdf(receipt, res);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPayments,
  getPayment,
  recordPayment,
  collectFifo,
  voidPayment,
  getMoneyReceipt,
  downloadReceiptPdf,
};
