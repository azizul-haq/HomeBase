const nodemailer = require('nodemailer');

const METHOD_LABELS = {
  CASH: 'Cash',
  BANK: 'Bank Transfer',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CHEQUE: 'Cheque',
  ONLINE_MOCK: 'Online Payment',
  ADVANCE_ADJUST: 'Advance Adjusted',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBdtEmail(amount) {
  const num = Number(amount) || 0;
  return `BDT ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateEmail(val) {
  if (!val) return 'N/A';
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMethodEmail(method) {
  if (!method) return 'Payment';
  const key = String(method).trim().toUpperCase();
  return METHOD_LABELS[key] || String(method).replace(/_/g, ' ');
}

function renderEmailTemplate({
  workspaceName = 'HomeBase',
  badge = 'NOTIFICATION',
  title,
  intro,
  detailsRows = [],
  ctaLabel,
  ctaUrl,
  note,
}) {
  const safeWorkspace = escapeHtml(workspaceName || 'HomeBase');
  const rowsHtml = detailsRows
    .filter((r) => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '')
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #E5EAEB;font-size:12px;color:#64748B;width:42%;">${escapeHtml(r.label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E5EAEB;font-size:13px;color:#0F172A;font-weight:${r.bold ? '700' : '600'};${r.mono ? 'font-family:monospace;' : ''}">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join('');

  const ctaHtml =
    ctaLabel && ctaUrl
      ? `
      <div style="margin:24px 0 8px 0;text-align:center;">
        <a href="${escapeHtml(ctaUrl)}"
           style="display:inline-block;background-color:#147A6E;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 24px;border-radius:8px;">
          ${escapeHtml(ctaLabel)}
        </a>
      </div>`
      : '';

  const noteHtml = note
    ? `<p style="margin:18px 0 0 0;font-size:12px;color:#64748B;line-height:1.5;">${escapeHtml(note)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#F1F5F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;background-color:#F1F5F6;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E5EAEB;">
          <tr>
            <td style="background-color:#122D2D;padding:24px 28px;border-bottom:4px solid #147A6E;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#17CF97;text-transform:uppercase;margin-bottom:4px;">${escapeHtml(badge)}</div>
              <div style="font-size:20px;font-weight:700;color:#FFFFFF;line-height:1.25;">${safeWorkspace}</div>
              <div style="font-size:11px;color:#C2D8D8;margin-top:4px;">Powered by HomeBase Property Management</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 10px 0;font-size:18px;font-weight:700;color:#0F172A;">${escapeHtml(title)}</h1>
              <p style="margin:0 0 20px 0;font-size:13.5px;color:#475569;line-height:1.6;">${escapeHtml(intro)}</p>
              ${
                rowsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5EAEB;border-radius:8px;overflow:hidden;background-color:#F8FAFB;">${rowsHtml}</table>`
                  : ''
              }
              ${ctaHtml}
              ${noteHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:#F8FAFB;border-top:1px solid #E5EAEB;font-size:11px;color:#64748B;text-align:center;">
              This is an automated message from ${safeWorkspace}. Please do not reply directly unless configured by your property manager.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function getMailFrom() {
  return process.env.MAIL_FROM || process.env.SMTP_USER || 'HomeBase <no-reply@homebase.local>';
}

/**
 * Low-level non-throwing email sender.
 * Supports Resend API (RESEND_API_KEY) or standard SMTP (SMTP_HOST/PORT/USER/PASS).
 * Gracefully skips when neither is configured.
 */
async function sendEmail({ to, subject, html, text }) {
  if (!to || !String(to).trim()) {
    return { sent: false, skipped: true };
  }

  const resendKey = process.env.RESEND_API_KEY;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const from = getMailFrom();

  if (!resendKey && !(smtpUser && smtpPass)) {
    console.log(`[Mailer] Skipped (not configured): "${subject}" -> ${to}`);
    return { sent: false, skipped: true };
  }

  try {
    if (resendKey) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        console.warn(`[Mailer] Resend API failed (${response.status}): ${errBody}`);
        return { sent: false, error: `Resend HTTP ${response.status}` };
      }

      const data = await response.json().catch(() => ({}));
      return { sent: true, provider: 'resend', id: data.id || null };
    }

    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
      text,
    });

    return { sent: true, provider: 'smtp', messageId: info.messageId || null };
  } catch (err) {
    console.warn('[Mailer] Delivery failed:', err.message);
    return { sent: false, error: err.message };
  }
}

async function sendTenantInviteEmail({
  to,
  tenantName,
  workspaceName = 'HomeBase',
  unitLabel,
  inviteUrl,
  expiresAt,
}) {
  const subject = `You're invited to ${workspaceName} Resident Portal`;
  const html = renderEmailTemplate({
    workspaceName,
    badge: 'RESIDENT INVITATION',
    title: `Welcome, ${tenantName || 'Resident'}!`,
    intro: `You have been invited by ${workspaceName} to activate your HomeBase Resident Portal account. View invoices, download money receipts, inspect your lease terms, and submit service requests online.`,
    detailsRows: [
      { label: 'Workspace', value: workspaceName, bold: true },
      unitLabel ? { label: 'Assigned Unit', value: unitLabel } : null,
      expiresAt ? { label: 'Invite Expires', value: formatDateEmail(expiresAt) } : null,
    ],
    ctaLabel: 'Activate Resident Account',
    ctaUrl: inviteUrl,
    note: inviteUrl
      ? `If the button does not work, copy and paste this link into your browser: ${inviteUrl}`
      : undefined,
  });

  const text = `Welcome ${tenantName || 'Resident'}! Activate your ${workspaceName} Resident Portal account: ${inviteUrl}`;
  return sendEmail({ to, subject, html, text });
}

async function sendOwnerWelcomeEmail({
  to,
  ownerName,
  workspaceName = 'HomeBase',
  loginUrl,
  joinCode,
  tempPassword,
}) {
  const subject = `Your ${workspaceName} Workspace is Ready on HomeBase`;
  const html = renderEmailTemplate({
    workspaceName,
    badge: 'WORKSPACE READY',
    title: `Welcome aboard, ${ownerName || 'Property Owner'}!`,
    intro: `Your HomeBase property management workspace has been provisioned. Sign in to configure your buildings, invite staff, and share your unique Workspace Join Code with prospective residents.`,
    detailsRows: [
      { label: 'Workspace Name', value: workspaceName, bold: true },
      { label: 'Login Email', value: to, mono: true },
      tempPassword ? { label: 'Temporary Password', value: tempPassword, mono: true } : null,
      joinCode ? { label: 'Workspace Join Code', value: joinCode, mono: true, bold: true } : null,
    ],
    ctaLabel: 'Sign In to Dashboard',
    ctaUrl: loginUrl,
    note: 'For security, please change your temporary password immediately after your first login.',
  });

  const text = `Welcome ${ownerName || 'Owner'}! Your ${workspaceName} workspace is ready. Login: ${loginUrl} | Email: ${to} | Join Code: ${joinCode || 'N/A'}`;
  return sendEmail({ to, subject, html, text });
}

async function sendPaymentReceiptEmail({
  to,
  tenantName,
  workspaceName = 'HomeBase',
  receiptNo,
  amountPaid,
  paymentMethod,
  date,
}) {
  const formattedAmt = formatBdtEmail(amountPaid);
  const subject = `Payment Receipt ${receiptNo} — ${formattedAmt}`;
  const html = renderEmailTemplate({
    workspaceName,
    badge: 'MONEY RECEIPT',
    title: `Payment Received — Thank You, ${tenantName || 'Resident'}`,
    intro: `Your payment has been successfully recorded by ${workspaceName}. Here is your confirmation summary for your records.`,
    detailsRows: [
      { label: 'Receipt Number', value: receiptNo, mono: true, bold: true },
      { label: 'Amount Paid', value: formattedAmt, bold: true },
      { label: 'Payment Method', value: formatMethodEmail(paymentMethod) },
      { label: 'Payment Date', value: formatDateEmail(date) },
    ],
    note: 'You can download the official PDF money receipt anytime from your Resident Portal.',
  });

  const text = `Payment received by ${workspaceName}. Receipt: ${receiptNo} | Amount: ${formattedAmt} | Method: ${formatMethodEmail(paymentMethod)} | Date: ${formatDateEmail(date)}`;
  return sendEmail({ to, subject, html, text });
}

module.exports = {
  sendEmail,
  sendTenantInviteEmail,
  sendOwnerWelcomeEmail,
  sendPaymentReceiptEmail,
};
