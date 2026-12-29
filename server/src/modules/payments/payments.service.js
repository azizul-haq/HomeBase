const paymentsRepo = require('./payments.repository');
const { query } = require('../../config/db');
const { sendPaymentReceiptEmail } = require('../../utils/mailer');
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
    const payment = await paymentsRepo.recordPayment(ownerId, userId, data);

    // Non-blocking payment receipt email
    if (payment?.tenant_email) {
      sendPaymentReceiptEmail({
        to: payment.tenant_email,
        tenantName: payment.tenant_name,
        workspaceName: payment.workspace_name || 'HomeBase',
        receiptNo: payment.receipt_no,
        amountPaid: payment.amount,
        paymentMethod: payment.method,
        date: payment.paid_on,
      }).catch((err) => {
        console.warn('[Mailer] Payment receipt email error:', err.message);
      });
    }

    return payment;
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function collectFifoDues(ownerId, userId, data) {
  try {
    const result = await paymentsRepo.collectFifoDues(ownerId, userId, data);

    // Non-blocking receipt email for FIFO collection
    if (result?.tenant_id && result.allocations?.length > 0) {
      (async () => {
        const [tRes, licRes] = await Promise.all([
          query(`SELECT email, full_name FROM tenants WHERE id = $1 LIMIT 1`, [result.tenant_id]),
          query(`SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`, [ownerId]),
        ]);
        const tenantEmail = tRes.rows[0]?.email;
        if (!tenantEmail) return;
        const firstReceipt = result.allocations[0].receipt_no;
        const receiptLabel =
          result.allocations.length > 1
            ? `${firstReceipt} (+${result.allocations.length - 1} more)`
            : firstReceipt;
        await sendPaymentReceiptEmail({
          to: tenantEmail,
          tenantName: tRes.rows[0]?.full_name || result.tenant_name,
          workspaceName: licRes.rows[0]?.workspace_name || 'HomeBase',
          receiptNo: receiptLabel,
          amountPaid: result.total_collected,
          paymentMethod: data.method,
          date: data.paid_on || new Date().toISOString().slice(0, 10),
        });
      })().catch((err) => {
        console.warn('[Mailer] FIFO receipt email error:', err.message);
      });
    }

    return result;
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

async function getMoneyReceipt(id, ownerId, user = null) {
  const receipt = await paymentsRepo.getReceiptData(id, ownerId);
  if (!receipt) {
    throw new AppError('Money receipt not found', 404);
  }
  if (user && user.role === 'TENANT') {
    const tRes = await query(`SELECT id FROM tenants WHERE user_id = $1 LIMIT 1`, [user.id]);
    const tenantId = tRes.rows[0]?.id;
    if (!tenantId || Number(receipt.tenant_id) !== Number(tenantId)) {
      throw new AppError('Forbidden: You can only view your own payment receipts', 403);
    }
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
