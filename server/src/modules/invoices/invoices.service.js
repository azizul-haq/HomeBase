const invoicesRepo = require('./invoices.repository');
const buildingsRepo = require('../buildings/buildings.repository');
const notificationsRepo = require('../notifications/notifications.repository');
const { sendEmail } = require('../../utils/mailer');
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

async function dispatchReminderForRow(row) {
  const dueAmount = Math.max(0, Number(row.total || 0) - Number(row.paid_amount || 0));
  if (dueAmount <= 0) return { notified: false, emailed: false };

  const daysOverdue = Number(row.days_overdue || 0);
  const formattedDue = `৳${Math.round(dueAmount).toLocaleString('en-IN')}`;
  const dueDateStr = row.due_date ? String(row.due_date).slice(0, 10) : '';
  const isOverdue = daysOverdue > 0;

  const title = isOverdue
    ? `Overdue Rent Reminder — ${row.invoice_no}`
    : `Rent Due Reminder — ${row.invoice_no}`;
  const message = isOverdue
    ? `Flat ${row.unit_no} (${row.building_name}): ${formattedDue} is ${daysOverdue} day(s) overdue (due ${dueDateStr}). Please clear your bill at your earliest convenience.`
    : `Flat ${row.unit_no} (${row.building_name}): ${formattedDue} is due on ${dueDateStr}. You can view and pay your bill from Bills & Receipts.`;
  const link = `/portal/invoices?pay=${row.id}`;

  let notified = false;
  if (row.tenant_user_id) {
    await notificationsRepo.createNotification({
      user_id: row.tenant_user_id,
      title,
      message,
      link,
    });
    notified = true;
  }

  let emailed = false;
  const recipientEmail = row.tenant_email || row.user_email;
  if (recipientEmail) {
    try {
      const res = await sendEmail({
        to: recipientEmail,
        subject: title,
        text: `Hello ${row.tenant_name},\n\n${message}\n\nThank you,\nHomeBase`,
        html: `<p>Hello <strong>${row.tenant_name}</strong>,</p><p>${message}</p><p>Thank you,<br/>HomeBase</p>`,
      });
      emailed = Boolean(res && !res.skipped);
    } catch {
      // Non-blocking: in-app notification already recorded
    }
  }

  return { notified, emailed };
}

async function sendInvoiceReminder(invoiceId, ownerId) {
  const res = await query(
    `SELECT i.id, i.invoice_no, i.total, i.paid_amount, i.due_date, i.status,
            GREATEST(0, (CURRENT_DATE - i.due_date::date))::int AS days_overdue,
            t.full_name AS tenant_name, t.email AS tenant_email, t.user_id AS tenant_user_id,
            u.unit_no, b.name AS building_name, usr.email AS user_email
     FROM invoices i
     JOIN tenants t ON t.id = i.tenant_id
     JOIN units u ON u.id = i.unit_id
     JOIN buildings b ON b.id = u.building_id
     LEFT JOIN users usr ON usr.id = t.user_id
     WHERE i.id = $1 AND i.owner_id = $2
     LIMIT 1`,
    [invoiceId, ownerId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new AppError('Invoice not found in your workspace', 404);
  }
  const dueAmount = Math.max(0, Number(row.total || 0) - Number(row.paid_amount || 0));
  if (row.status === 'PAID' || row.status === 'CANCELLED' || dueAmount <= 0) {
    throw new AppError('This invoice has no remaining due balance', 400);
  }

  const delivery = await dispatchReminderForRow(row);
  return {
    invoice_id: row.id,
    invoice_no: row.invoice_no,
    tenant_name: row.tenant_name,
    notified: delivery.notified,
    emailed: delivery.emailed,
  };
}

async function sendAutomatedRentReminders(ownerId = null) {
  const params = [];
  let ownerClause = '';
  if (ownerId) {
    params.push(ownerId);
    ownerClause = `AND i.owner_id = $1`;
  }

  // Target all unpaid/partial invoices that are overdue OR due within the next 3 days
  const res = await query(
    `SELECT i.id, i.invoice_no, i.total, i.paid_amount, i.due_date, i.status,
            GREATEST(0, (CURRENT_DATE - i.due_date::date))::int AS days_overdue,
            t.full_name AS tenant_name, t.email AS tenant_email, t.user_id AS tenant_user_id,
            u.unit_no, b.name AS building_name, usr.email AS user_email
     FROM invoices i
     JOIN tenants t ON t.id = i.tenant_id
     JOIN units u ON u.id = i.unit_id
     JOIN buildings b ON b.id = u.building_id
     LEFT JOIN users usr ON usr.id = t.user_id
     WHERE i.status IN ('UNPAID', 'PARTIAL', 'OVERDUE')
       AND (i.total - i.paid_amount) > 0
       AND i.due_date::date <= (CURRENT_DATE + INTERVAL '3 days')
       ${ownerClause}
     ORDER BY i.due_date ASC`,
    params
  );

  let reminders_sent = 0;
  let emails_sent = 0;
  let skipped_recent = 0;

  for (const row of res.rows) {
    const link = `/portal/invoices?pay=${row.id}`;
    if (row.tenant_user_id) {
      const alreadySent = await notificationsRepo.hasRecentNotification(
        row.tenant_user_id,
        'Rent',
        link
      );
      const alreadySentOverdue = await notificationsRepo.hasRecentNotification(
        row.tenant_user_id,
        'Overdue',
        link
      );
      if (alreadySent || alreadySentOverdue) {
        skipped_recent += 1;
        continue;
      }
    }

    const delivery = await dispatchReminderForRow(row);
    if (delivery.notified) reminders_sent += 1;
    if (delivery.emailed) emails_sent += 1;
  }

  return {
    checked: res.rows.length,
    reminders_sent,
    emails_sent,
    skipped_recent,
  };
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
  sendInvoiceReminder,
  sendAutomatedRentReminders,
};
