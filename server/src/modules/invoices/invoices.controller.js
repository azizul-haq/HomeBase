const invoicesService = require('./invoices.service');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

async function listInvoices(req, res, next) {
  try {
    const result = await invoicesService.getInvoices(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function precheckInvoices(req, res, next) {
  try {
    const data = await invoicesService.precheckInvoices(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getInvoice(req, res, next) {
  try {
    const invoice = await invoicesService.getInvoiceById(req.params.id, req.user.owner_id, req.user);
    res.status(200).json({
      success: true,
      data: invoice,
    });
  } catch (err) {
    next(err);
  }
}

async function generateInvoices(req, res, next) {
  try {
    const results = await invoicesService.generateInvoices(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: `Invoice generation complete: ${results.generated_count} generated, ${results.skipped_count} skipped`,
      data: results,
    });
  } catch (err) {
    next(err);
  }
}

async function cancelInvoice(req, res, next) {
  try {
    const preCancel = await invoicesService.getInvoiceById(req.params.id, req.user.owner_id, req.user);
    const invoice = await invoicesService.cancelInvoice(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body.cancelled_reason
    );
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'VOID',
      entityType: 'invoice',
      entityId: invoice.id,
      entityCode: invoice.invoice_no,
      summary: `invoice ${invoice.invoice_no} (BDT ${invoice.total}) — reason: ${req.body.cancelled_reason || 'N/A'}`,
      snapshot: preCancel,
      ipAddress: extractIp(req),
    });
    res.status(200).json({
      success: true,
      message: `Invoice ${invoice.invoice_no} cancelled successfully`,
      data: invoice,
    });
  } catch (err) {
    next(err);
  }
}

const { generateInvoicePdf } = require('../../utils/pdfGenerator');

async function downloadInvoicePdf(req, res, next) {
  try {
    const invoice = await invoicesService.getInvoiceById(req.params.id, req.user.owner_id, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Invoice-${invoice.invoice_no}.pdf"`
    );
    await generateInvoicePdf(invoice, res);
  } catch (err) {
    next(err);
  }
}

async function getAgingDues(req, res, next) {
  try {
    const dues = await invoicesService.getAgingDues(req.user.owner_id, req.query);
    res.status(200).json({
      success: true,
      data: dues,
    });
  } catch (err) {
    next(err);
  }
}

async function runLateFeeJob(req, res, next) {
  try {
    const result = await invoicesService.assessLateFees(req.user.owner_id);
    res.status(200).json({
      success: true,
      message: `Late fee assessment complete: ${result.assessed_count} invoice(s) assessed`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function waiveLateFee(req, res, next) {
  try {
    const invoice = await invoicesService.waiveLateFee(
      req.params.id,
      req.user.owner_id,
      req.user.id,
      req.body.reason
    );
    res.status(200).json({
      success: true,
      message: `Late fee waived on invoice ${invoice.invoice_no}`,
      data: invoice,
    });
  } catch (err) {
    next(err);
  }
}

async function sendInvoiceReminder(req, res, next) {
  try {
    const result = await invoicesService.sendInvoiceReminder(
      req.params.id,
      req.user.owner_id
    );
    res.status(200).json({
      success: true,
      message: `Rent reminder sent to ${result.tenant_name}`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function runRentReminders(req, res, next) {
  try {
    const result = await invoicesService.sendAutomatedRentReminders(req.user.owner_id);
    res.status(200).json({
      success: true,
      message:
        result.reminders_sent > 0
          ? `Sent ${result.reminders_sent} rent reminder(s) to tenants`
          : 'All due tenants were already reminded recently',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listInvoices,
  precheckInvoices,
  getInvoice,
  generateInvoices,
  cancelInvoice,
  downloadInvoicePdf,
  getAgingDues,
  runLateFeeJob,
  waiveLateFee,
  sendInvoiceReminder,
  runRentReminders,
};
