const PDFDocument = require('pdfkit');
const { formatEntityId } = require('./entityId');
const { formatDhakaBillingMonth, formatDhakaDate } = require('./dateDhaka');

// Official 4-leaf geometric HomeBase logogram (matches client/public/favicon.svg)
const LOGO_PATHS = [
  'M20.3018 10.27C20.3018 15.7928 15.8246 20.27 10.3018 20.27H0.301758V10.27C0.301758 4.74714 4.7789 0.269989 10.3018 0.269989C15.8246 0.269989 20.3018 4.74714 20.3018 10.27Z',
  'M20.3018 30.27C20.3018 24.7471 24.7789 20.27 30.3018 20.27H40.3018V30.27C40.3018 35.7928 35.8246 40.27 30.3018 40.27C24.7789 40.27 20.3018 35.7928 20.3018 30.27Z',
  'M0.301758 30.27C0.301758 35.7928 4.7789 40.27 10.3018 40.27H20.3018V30.27C20.3018 24.7471 15.8246 20.27 10.3018 20.27C4.7789 20.27 0.301758 24.7471 0.301758 30.27Z',
  'M40.3018 10.27C40.3018 4.74714 35.8246 0.269989 30.3018 0.269989H20.3018V10.27C20.3018 15.7928 24.7789 20.27 30.3018 20.27C35.8246 20.27 40.3018 15.7928 40.3018 10.27Z',
];

function drawHomeBaseLogo(doc, x, y, size = 32) {
  const scale = size / 41;
  doc.save();
  doc.translate(x, y);
  doc.scale(scale);
  doc.translate(0.2, 0.5);
  for (const d of LOGO_PATHS) {
    doc.path(d).fill('#17CF97');
  }
  doc.restore();
}

// Executive Teal Design System Palette
const COLORS = {
  headerBg: '#122D2D',
  primary: '#147A6E',
  primarySoft: '#E6F4F2',
  dark: '#0F172A',
  secondary: '#334155',
  muted: '#475569',
  border: '#E2E8F0',
  rowAlt: '#F8FAFC',
  emerald: '#059669',
  amber: '#D97706',
  crimson: '#DC2626',
  slate: '#475569',
  white: '#FFFFFF',
};

const METHOD_LABELS = {
  CASH: 'Cash',
  BANK: 'Bank Transfer',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CHEQUE: 'Cheque',
  ONLINE_MOCK: 'Online Payment',
  ADVANCE_ADJUST: 'Advance Adjusted',
  SECURITY_ADJUST: 'Security Deposit Adjusted',
};

function sanitizePdfText(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/\u09F3\s*/g, 'BDT ')
    .replace(/\u2212/g, '-')
    .replace(/\u2192/g, '->');
}

function formatBdt(amount) {
  const num = Number(amount) || 0;
  return `BDT ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMethodLabel(method) {
  if (!method) return '—';
  const key = String(method).trim().toUpperCase();
  if (METHOD_LABELS[key]) return METHOD_LABELS[key];
  return String(method)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPdfDate(val) {
  if (!val) return 'N/A';
  const ymd = formatDhakaDate(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    const [y, m, d] = ymd.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    return utcDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
  const parsed = new Date(val);
  if (isNaN(parsed.getTime())) return sanitizePdfText(val);
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });
}

function drawExecutiveHeader(doc, { brandName, buildingLine, docLabel, docNo, statusText, statusColor }) {
  // Deep Teal top banner
  doc.rect(0, 0, doc.page.width, 102).fill(COLORS.headerBg);
  // Crisp Executive Teal accent stripe
  doc.rect(0, 102, doc.page.width, 4).fill(COLORS.primary);

  // Left side: Official Logo + Workspace Brand & Property
  drawHomeBaseLogo(doc, 40, 30, 32);

  doc
    .fillColor(COLORS.white)
    .fontSize(20)
    .font('Helvetica-Bold')
    .text(brandName || 'HomeBase', 82, 28, { width: 275, ellipsis: true });

  if (buildingLine) {
    doc
      .fillColor('#D1E5E4')
      .fontSize(9)
      .font('Helvetica')
      .text(buildingLine, 82, 56, { width: 275, ellipsis: true });
  }

  doc
    .fillColor('#A9C9C7')
    .fontSize(8)
    .font('Helvetica')
    .text('Property Management & Billing Statement', 82, 72);

  // Right side: Document Type, No, Status
  doc
    .fillColor('#D1E5E4')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text(docLabel, 360, 28, { width: 195, align: 'right' });

  doc
    .fillColor(COLORS.white)
    .fontSize(13)
    .font('Helvetica-Bold')
    .text(docNo || '', 360, 44, { width: 195, align: 'right' });

  if (statusText) {
    const pillWidth = Math.max(76, statusText.length * 6.5 + 18);
    const pillX = 555 - pillWidth;
    doc.roundedRect(pillX, 68, pillWidth, 18, 9).fill(statusColor || COLORS.primary);
    doc
      .fillColor(COLORS.white)
      .fontSize(8)
      .font('Helvetica-Bold')
      .text(statusText, pillX, 73, { width: pillWidth, align: 'center' });
  }
}

function drawFooters(doc, disclaimer) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .moveTo(40, 790)
      .lineTo(555, 790)
      .stroke();

    doc
      .fillColor(COLORS.muted)
      .fontSize(7.5)
      .font('Helvetica')
      .text(disclaimer, 40, 798, { width: 410 })
      .text(`Page ${i + 1} of ${range.count}`, 470, 798, { width: 85, align: 'right' });
  }
}

function generateInvoicePdf(invoice, stream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true,
      });

      doc.pipe(stream);

      const brandName = invoice.workspace_name || 'HomeBase';
      const buildingLine = [invoice.building_name, invoice.building_address]
        .filter(Boolean)
        .join('  •  ');

      const statusUpper = String(invoice.status || 'UNPAID').toUpperCase();
      const statusColor =
        statusUpper === 'PAID'
          ? COLORS.emerald
          : statusUpper === 'PARTIAL'
          ? COLORS.amber
          : statusUpper === 'CANCELLED'
          ? COLORS.slate
          : COLORS.crimson;

      drawExecutiveHeader(doc, {
        brandName,
        buildingLine,
        docLabel: 'INVOICE',
        docNo: invoice.invoice_no,
        statusText: statusUpper,
        statusColor,
      });

      // 2. Billing & Tenant Info Box
      const topY = 128;

      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('BILLED TO / RESIDENT', 40, topY);

      const tenantCode = invoice.tenant_id ? formatEntityId('tenant', invoice.tenant_id) : '';
      const unitCode = invoice.unit_id ? formatEntityId('unit', invoice.unit_id) : '';
      const agrCode = invoice.agreement_id ? formatEntityId('agreement', invoice.agreement_id) : '';

      doc
        .fillColor(COLORS.dark)
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(
          `${tenantCode ? `${tenantCode} · ` : ''}${invoice.tenant_name || '—'}`,
          40,
          topY + 14,
          { width: 275, ellipsis: true }
        );

      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(`Phone: ${invoice.tenant_phone || 'N/A'}`, 40, topY + 32)
        .text(`Email: ${invoice.tenant_email || 'N/A'}`, 40, topY + 46)
        .text(`National ID: ${invoice.tenant_nid || 'Verified on file'}`, 40, topY + 60);

      // Right Column: Property & Dates
      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('PROPERTY & BILLING DETAILS', 330, topY);

      doc
        .fillColor(COLORS.dark)
        .fontSize(10.5)
        .font('Helvetica-Bold')
        .text(
          `${unitCode ? `${unitCode} · ` : ''}Unit ${invoice.unit_no} (${invoice.building_name})`,
          330,
          topY + 14,
          { width: 225, ellipsis: true }
        );

      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(
          `${agrCode ? `Agreement: ${agrCode}  •  ` : ''}Month: ${formatDhakaBillingMonth(invoice.billing_month, 'short')}`,
          330,
          topY + 32
        )
        .text(`Issue Date: ${formatPdfDate(invoice.issue_date)}`, 330, topY + 46)
        .text(`Payment Due Date: ${formatPdfDate(invoice.due_date)}`, 330, topY + 60);

      // 3. Line Items Table Header
      let tableY = 216;

      doc.rect(40, tableY, 515, 24).fill(COLORS.primarySoft);
      doc
        .strokeColor(COLORS.primary)
        .lineWidth(0.75)
        .moveTo(40, tableY + 24)
        .lineTo(555, tableY + 24)
        .stroke();

      doc
        .fillColor(COLORS.headerBg)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('CATEGORY', 50, tableY + 8)
        .text('DESCRIPTION', 130, tableY + 8)
        .text('QTY', 330, tableY + 8, { width: 35, align: 'right' })
        .text('RATE', 372, tableY + 8, { width: 82, align: 'right' })
        .text('AMOUNT', 462, tableY + 8, { width: 83, align: 'right' });

      tableY += 24;

      // Line Items Rows
      const items = invoice.items || [];
      items.forEach((item, index) => {
        if (tableY > 720) {
          doc.addPage();
          tableY = 50;
        }
        const rowHeight = 23;
        doc.rect(40, tableY, 515, rowHeight).fill(index % 2 === 0 ? COLORS.white : COLORS.rowAlt);
        doc
          .strokeColor(COLORS.border)
          .lineWidth(0.5)
          .moveTo(40, tableY + rowHeight)
          .lineTo(555, tableY + rowHeight)
          .stroke();

        const catLabel = sanitizePdfText(String(item.item_type || '').replace(/_/g, ' '));
        doc
          .fillColor(COLORS.secondary)
          .fontSize(8)
          .font('Helvetica-Bold')
          .text(catLabel, 50, tableY + 7, { width: 75, ellipsis: true })
          .fillColor(COLORS.dark)
          .fontSize(8.5)
          .font('Helvetica')
          .text(sanitizePdfText(item.description || '—'), 130, tableY + 7, { width: 195, ellipsis: true })
          .text(String(Number(item.quantity || 0).toFixed(0)), 330, tableY + 7, {
            width: 35,
            align: 'right',
          })
          .text(formatBdt(item.unit_price), 372, tableY + 7, { width: 82, align: 'right' })
          .font('Helvetica-Bold')
          .text(formatBdt(item.amount), 462, tableY + 7, { width: 83, align: 'right' });

        tableY += rowHeight;
      });

      // 4. Financial Totals Box
      tableY += 18;

      const subtotal = Number(invoice.subtotal) || 0;
      const lateFee = Number(invoice.late_fee) || 0;
      const discount = Number(invoice.discount) || 0;
      const total = Number(invoice.total) || 0;
      const paid = Number(invoice.paid_amount) || 0;
      const due = Math.max(0, total - paid);

      const boxHeight = 104 + (lateFee > 0 ? 15 : 0) + (discount > 0 ? 15 : 0);
      if (tableY + boxHeight > 740) {
        doc.addPage();
        tableY = 50;
      }
      const summaryX = 335;
      const summaryWidth = 220;

      doc
        .roundedRect(summaryX, tableY, summaryWidth, boxHeight, 6)
        .fillAndStroke(COLORS.rowAlt, COLORS.border);

      let sumLineY = tableY + 12;

      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text('Subtotal', summaryX + 12, sumLineY)
        .text(formatBdt(subtotal), summaryX + 90, sumLineY, { width: 118, align: 'right' });

      if (lateFee > 0) {
        sumLineY += 15;
        doc
          .fillColor(COLORS.crimson)
          .text('Late Fee', summaryX + 12, sumLineY)
          .text(`+ ${formatBdt(lateFee)}`, summaryX + 90, sumLineY, {
            width: 118,
            align: 'right',
          });
      }

      if (discount > 0) {
        sumLineY += 15;
        doc
          .fillColor(COLORS.emerald)
          .text('Discount', summaryX + 12, sumLineY)
          .text(`- ${formatBdt(discount)}`, summaryX + 90, sumLineY, {
            width: 118,
            align: 'right',
          });
      }

      sumLineY += 18;
      doc
        .strokeColor(COLORS.border)
        .lineWidth(0.75)
        .moveTo(summaryX + 12, sumLineY)
        .lineTo(summaryX + summaryWidth - 12, sumLineY)
        .stroke();

      sumLineY += 8;
      doc
        .fillColor(COLORS.dark)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Total Invoiced', summaryX + 12, sumLineY)
        .text(formatBdt(total), summaryX + 90, sumLineY, { width: 118, align: 'right' });

      sumLineY += 17;
      doc
        .fillColor(COLORS.emerald)
        .fontSize(9)
        .font('Helvetica')
        .text('Amount Paid', summaryX + 12, sumLineY)
        .text(formatBdt(paid), summaryX + 90, sumLineY, { width: 118, align: 'right' });

      sumLineY += 18;
      doc
        .fillColor(COLORS.primary)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Balance Due', summaryX + 12, sumLineY)
        .text(formatBdt(due), summaryX + 90, sumLineY, { width: 118, align: 'right' });

      // 5. Payment Receipts History (if any)
      if (invoice.payments && invoice.payments.length > 0) {
        let payY = Math.max(tableY + boxHeight + 22, 390);
        if (payY > 720) {
          doc.addPage();
          payY = 50;
        }

        doc
          .fillColor(COLORS.primary)
          .fontSize(8.5)
          .font('Helvetica-Bold')
          .text('PAYMENT RECEIPTS RECORDED', 40, payY);

        payY += 14;

        invoice.payments.forEach((p) => {
          if (payY > 750) {
            doc.addPage();
            payY = 50;
          }
          doc
            .fontSize(8)
            .font('Helvetica')
            .fillColor(p.is_void ? COLORS.crimson : COLORS.dark)
            .text(
              `Receipt #${p.receipt_no}  •  ${formatPdfDate(p.paid_on)}  •  ${formatMethodLabel(p.method)}  •  ${formatBdt(p.amount)}${p.is_void ? ' (VOIDED)' : ''}`,
              40,
              payY
            );
          payY += 13;
        });
      }

      drawFooters(
        doc,
        `Generated by ${brandName} • Computer-generated invoice; no physical signature required.`
      );

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

function generateReceiptPdf(receipt, stream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true,
      });

      doc.pipe(stream);

      const brandName = receipt.workspace_name || 'HomeBase';
      const buildingLine = [receipt.building_name, receipt.building_address]
        .filter(Boolean)
        .join('  •  ');
      const isVoid = Boolean(receipt.is_void);

      drawExecutiveHeader(doc, {
        brandName,
        buildingLine,
        docLabel: 'MONEY RECEIPT',
        docNo: receipt.receipt_no,
        statusText: isVoid ? 'VOIDED' : 'PAID',
        statusColor: isVoid ? COLORS.crimson : COLORS.emerald,
      });

      // Highlight Amount Paid Banner
      const heroY = 128;
      doc
        .roundedRect(40, heroY, 515, 74, 8)
        .fillAndStroke(isVoid ? '#FEF2F2' : COLORS.primarySoft, isVoid ? '#FECACA' : COLORS.primary);

      doc
        .fillColor(isVoid ? COLORS.crimson : COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text(isVoid ? 'AMOUNT RECEIVED (VOIDED)' : 'AMOUNT RECEIVED', 58, heroY + 14);

      doc
        .fillColor(isVoid ? COLORS.crimson : COLORS.headerBg)
        .fontSize(24)
        .font('Helvetica-Bold')
        .text(formatBdt(receipt.amount), 58, heroY + 29);

      // Stamp badge on right of hero banner
      doc
        .fillColor(COLORS.secondary)
        .fontSize(8.5)
        .font('Helvetica')
        .text(`Payment Date: ${formatPdfDate(receipt.paid_on)}`, 360, heroY + 22, {
          width: 175,
          align: 'right',
        })
        .text(`Method: ${formatMethodLabel(receipt.method)}`, 360, heroY + 38, {
          width: 175,
          align: 'right',
        })
        .text(`Ref / TrxID: ${receipt.reference_no || '—'}`, 360, heroY + 52, {
          width: 175,
          align: 'right',
        });

      // 2. Payer & Property Info Grid
      const infoY = 224;

      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('RECEIVED FROM', 40, infoY);

      const rTenantCode = receipt.tenant_id ? formatEntityId('tenant', receipt.tenant_id) : '';
      const rUnitCode = receipt.unit_id ? formatEntityId('unit', receipt.unit_id) : '';
      const rAgrCode = receipt.agreement_id ? formatEntityId('agreement', receipt.agreement_id) : '';

      doc
        .fillColor(COLORS.dark)
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(
          `${rTenantCode ? `${rTenantCode} · ` : ''}${receipt.tenant_name || '—'}`,
          40,
          infoY + 14,
          { width: 275, ellipsis: true }
        );

      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(`Phone: ${receipt.tenant_phone || 'N/A'}`, 40, infoY + 32)
        .text(`Email: ${receipt.tenant_email || 'N/A'}`, 40, infoY + 46);

      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('PROPERTY & RECEIPT DETAILS', 330, infoY);

      doc
        .fillColor(COLORS.dark)
        .fontSize(10.5)
        .font('Helvetica-Bold')
        .text(
          `${rUnitCode ? `${rUnitCode} · ` : ''}Unit ${receipt.unit_no} (${receipt.building_name})`,
          330,
          infoY + 14,
          { width: 225, ellipsis: true }
        );

      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(
          `Received By: ${receipt.received_by_name || 'Online / Auto-Adjustment'}`,
          330,
          infoY + 32
        )
        .text(
          `${rAgrCode ? `Agreement: ${rAgrCode}  •  ` : ''}Date: ${formatPdfDate(receipt.paid_on)}`,
          330,
          infoY + 46
        );

      // 3. Invoice Allocation Breakdown
      let tblY = 300;
      doc
        .fillColor(COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('INVOICE ALLOCATION BREAKDOWN', 40, tblY);

      tblY += 16;
      doc.rect(40, tblY, 515, 24).fill(COLORS.primarySoft);
      doc
        .strokeColor(COLORS.primary)
        .lineWidth(0.75)
        .moveTo(40, tblY + 24)
        .lineTo(555, tblY + 24)
        .stroke();

      doc
        .fillColor(COLORS.headerBg)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('INVOICE NO', 50, tblY + 8)
        .text('MONTH', 155, tblY + 8)
        .text('TOTAL BILLED', 225, tblY + 8, { width: 85, align: 'right' })
        .text('TOTAL PAID', 320, tblY + 8, { width: 85, align: 'right' })
        .text('REMAINING DUE', 415, tblY + 8, { width: 85, align: 'right' })
        .text('STATUS', 505, tblY + 8, { width: 45, align: 'right' });

      tblY += 24;
      doc.rect(40, tblY, 515, 26).fill(COLORS.white);
      doc
        .strokeColor(COLORS.border)
        .lineWidth(0.5)
        .rect(40, tblY, 515, 26)
        .stroke();

      const dueAmount = Math.max(
        0,
        Number(receipt.invoice_due_amount ?? (Number(receipt.invoice_total || 0) - Number(receipt.invoice_paid_amount || 0)))
      );

      doc
        .fillColor(COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text(receipt.invoice_no || '—', 50, tblY + 9)
        .fillColor(COLORS.dark)
        .font('Helvetica')
        .text(formatDhakaBillingMonth(receipt.billing_month, 'short'), 155, tblY + 9)
        .text(formatBdt(receipt.invoice_total), 225, tblY + 9, { width: 85, align: 'right' })
        .fillColor(COLORS.emerald)
        .text(formatBdt(receipt.invoice_paid_amount), 320, tblY + 9, { width: 85, align: 'right' })
        .fillColor(dueAmount > 0 ? COLORS.crimson : COLORS.dark)
        .font('Helvetica-Bold')
        .text(formatBdt(dueAmount), 415, tblY + 9, { width: 85, align: 'right' })
        .fillColor(COLORS.secondary)
        .fontSize(7.5)
        .text(String(receipt.invoice_status || '—').toUpperCase(), 505, tblY + 9, {
          width: 45,
          align: 'right',
        });

      let extraY = tblY + 46;

      // Void notice or Payment note
      if (isVoid) {
        doc
          .roundedRect(40, extraY, 515, 52, 6)
          .fillAndStroke('#FEF2F2', '#FECACA');
        doc
          .fillColor(COLORS.crimson)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('THIS PAYMENT RECEIPT HAS BEEN VOIDED', 52, extraY + 12);
        doc
          .fillColor(COLORS.dark)
          .fontSize(8.5)
          .font('Helvetica')
          .text(
            `Reason: ${sanitizePdfText(receipt.void_reason || 'Administrative reversal')}  •  Voided by: ${sanitizePdfText(receipt.voided_by_name || 'Admin')}`,
            52,
            extraY + 29,
            { width: 490 }
          );
        extraY += 70;
      } else if (receipt.note) {
        doc
          .roundedRect(40, extraY, 515, 44, 6)
          .fillAndStroke(COLORS.rowAlt, COLORS.border);
        doc
          .fillColor(COLORS.muted)
          .fontSize(8)
          .font('Helvetica-Bold')
          .text('PAYMENT NOTE', 52, extraY + 10);
        doc
          .fillColor(COLORS.dark)
          .fontSize(8.5)
          .font('Helvetica')
          .text(sanitizePdfText(receipt.note), 52, extraY + 23, { width: 490 });
        extraY += 62;
      }

      // Clean PAID / VOID Stamp Box
      const stampColor = isVoid ? COLORS.crimson : COLORS.emerald;
      doc
        .roundedRect(40, extraY + 12, 160, 40, 6)
        .lineWidth(1.5)
        .strokeColor(stampColor)
        .stroke();
      doc
        .fillColor(stampColor)
        .fontSize(13)
        .font('Helvetica-Bold')
        .text(isVoid ? 'VOIDED' : 'PAYMENT RECEIVED', 40, extraY + 25, {
          width: 160,
          align: 'center',
        });

      drawFooters(
        doc,
        `Generated by ${brandName} • Official electronic money receipt; no physical signature required.`
      );

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

function drawSignatureBlocks(doc, y, { landlordName, tenantName }) {
  let sigY = y;
  if (sigY > 665) {
    doc.addPage();
    sigY = 72;
  }

  const leftX = 40;
  const rightX = 325;
  const lineW = 225;

  doc
    .fillColor(COLORS.primary)
    .fontSize(8)
    .font('Helvetica-Bold')
    .text('SIGNATURES & ACKNOWLEDGEMENT', leftX, sigY);

  sigY += 42;

  // Landlord signature line
  doc
    .strokeColor(COLORS.secondary)
    .lineWidth(0.75)
    .moveTo(leftX, sigY)
    .lineTo(leftX + lineW, sigY)
    .stroke();

  doc
    .fillColor(COLORS.dark)
    .fontSize(9)
    .font('Helvetica-Bold')
    .text('Landlord / Authorized Representative', leftX, sigY + 6)
    .fillColor(COLORS.secondary)
    .fontSize(8.5)
    .font('Helvetica')
    .text(landlordName || 'Property Management', leftX, sigY + 19)
    .fillColor(COLORS.muted)
    .fontSize(8)
    .text('Date: ________________________', leftX, sigY + 34);

  // Tenant signature line
  doc
    .strokeColor(COLORS.secondary)
    .lineWidth(0.75)
    .moveTo(rightX, sigY)
    .lineTo(rightX + lineW, sigY)
    .stroke();

  doc
    .fillColor(COLORS.dark)
    .fontSize(9)
    .font('Helvetica-Bold')
    .text('Tenant / Resident', rightX, sigY + 6)
    .fillColor(COLORS.secondary)
    .fontSize(8.5)
    .font('Helvetica')
    .text(tenantName || 'Resident', rightX, sigY + 19)
    .fillColor(COLORS.muted)
    .fontSize(8)
    .text('Date: ________________________', rightX, sigY + 34);

  return sigY + 54;
}

function formatLateFeePolicy(agreement) {
  const type = String(agreement.late_fee_type || 'NONE').toUpperCase();
  const val = Number(agreement.late_fee_value) || 0;
  if (type === 'NONE' || val <= 0) return 'No late fee';
  if (type === 'PERCENT') return `${val}% of overdue rent`;
  return `${formatBdt(val)} flat fee`;
}

function generateAgreementPdf(agreementData, stream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true,
      });

      doc.pipe(stream);

      const brandName = agreementData.workspace_name || 'HomeBase';
      const agrCode = formatEntityId('agreement', agreementData.id);
      const bldCode = agreementData.building_id ? formatEntityId('building', agreementData.building_id) : '';
      const unitCode = agreementData.unit_id ? formatEntityId('unit', agreementData.unit_id) : '';
      const tenantCode = agreementData.tenant_id ? formatEntityId('tenant', agreementData.tenant_id) : '';

      const buildingLine = [bldCode, agreementData.building_name, agreementData.building_address]
        .filter(Boolean)
        .join('  •  ');

      const statusUpper = String(agreementData.status || 'ACTIVE').toUpperCase();
      const statusColor =
        statusUpper === 'ACTIVE'
          ? COLORS.emerald
          : statusUpper === 'EXPIRED'
          ? COLORS.amber
          : COLORS.crimson;

      drawExecutiveHeader(doc, {
        brandName,
        buildingLine,
        docLabel: 'TENANCY AGREEMENT',
        docNo: agrCode,
        statusText: statusUpper,
        statusColor,
      });

      // 1. Landlord & Tenant Details
      const topY = 126;

      doc
        .roundedRect(40, topY, 248, 96, 6)
        .fillAndStroke(COLORS.rowAlt, COLORS.border);
      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('LANDLORD / MANAGEMENT', 52, topY + 10);
      doc
        .fillColor(COLORS.dark)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(brandName, 52, topY + 24, { width: 224, ellipsis: true });
      doc
        .fillColor(COLORS.secondary)
        .fontSize(8.5)
        .font('Helvetica')
        .text(`Representative: ${agreementData.landlord_name || 'Property Owner'}`, 52, topY + 41, { width: 224, ellipsis: true })
        .text(`Phone: ${agreementData.landlord_phone || 'N/A'}`, 52, topY + 55)
        .text(`Email: ${agreementData.landlord_email || 'N/A'}`, 52, topY + 69, { width: 224, ellipsis: true });

      doc
        .roundedRect(307, topY, 248, 96, 6)
        .fillAndStroke(COLORS.rowAlt, COLORS.border);
      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('TENANT / RESIDENT', 319, topY + 10);
      doc
        .fillColor(COLORS.dark)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(`${tenantCode ? `${tenantCode} · ` : ''}${agreementData.tenant_name || '—'}`, 319, topY + 24, { width: 224, ellipsis: true });
      const emergencyLine = agreementData.emergency_contact_name
        ? `${agreementData.emergency_contact_name}${agreementData.emergency_contact_relation ? ` (${agreementData.emergency_contact_relation})` : ''}${agreementData.emergency_contact_phone ? ` · ${agreementData.emergency_contact_phone}` : ''}`
        : 'Not provided';
      doc
        .fillColor(COLORS.secondary)
        .fontSize(8.5)
        .font('Helvetica')
        .text(`Phone: ${agreementData.tenant_phone || 'N/A'}`, 319, topY + 41)
        .text(`National ID: ${agreementData.tenant_nid || 'Verified on file'}`, 319, topY + 55)
        .text(`Emergency: ${emergencyLine}`, 319, topY + 69, { width: 224, ellipsis: true });

      // 2. Property & Lease Terms Table
      let y = 240;
      doc
        .fillColor(COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('PROPERTY & LEASE TERMS', 40, y);

      y += 14;
      const floorText = agreementData.floor_label || (agreementData.floor_no !== undefined ? `Floor ${agreementData.floor_no}` : '—');
      const unitSpecs = [
        agreementData.bedrooms ? `${agreementData.bedrooms} Bed` : null,
        agreementData.bathrooms ? `${agreementData.bathrooms} Bath` : null,
        agreementData.area_sqft ? `${agreementData.area_sqft} sqft` : null,
      ].filter(Boolean).join(' · ');

      const noticeText = agreementData.notice_period_days
        ? `${agreementData.notice_period_days} Days`
        : '30 Days (Standard)';

      const termRows = [
        ['Building', `${bldCode ? `${bldCode} · ` : ''}${agreementData.building_name || '—'}`, 'Apartment Unit', `${unitCode ? `${unitCode} · ` : ''}Unit ${agreementData.unit_no || '—'}`],
        ['Floor & Specs', `${floorText}${unitSpecs ? ` (${unitSpecs})` : ''}`, 'Lease Period', `${formatPdfDate(agreementData.start_date)} to ${formatPdfDate(agreementData.end_date)}`],
        ['Monthly Rent', formatBdt(agreementData.monthly_rent), 'Service Charge', formatBdt(agreementData.service_charge || 0)],
        ['Due Day / Grace', `Day ${agreementData.due_day || 10}  •  ${agreementData.grace_days || 0} day(s) grace`, 'Notice Period', noticeText],
        ['Annual Increment', `${Number(agreementData.annual_increment_percent || 0)}% per year`, 'Late Fee Policy', formatLateFeePolicy(agreementData)],
      ];

      termRows.forEach((row, idx) => {
        const rh = 24;
        doc.rect(40, y, 515, rh).fill(idx % 2 === 0 ? COLORS.white : COLORS.rowAlt);
        doc
          .strokeColor(COLORS.border)
          .lineWidth(0.5)
          .rect(40, y, 515, rh)
          .stroke();

        doc
          .fillColor(COLORS.muted)
          .fontSize(8)
          .font('Helvetica-Bold')
          .text(row[0], 50, y + 8, { width: 88 })
          .fillColor(COLORS.dark)
          .fontSize(8.5)
          .font(idx === 2 ? 'Helvetica-Bold' : 'Helvetica')
          .text(row[1], 140, y + 8, { width: 152, ellipsis: true })
          .fillColor(COLORS.muted)
          .fontSize(8)
          .font('Helvetica-Bold')
          .text(row[2], 304, y + 8, { width: 88 })
          .fillColor(COLORS.dark)
          .fontSize(8.5)
          .font(idx === 2 ? 'Helvetica-Bold' : 'Helvetica')
          .text(row[3], 394, y + 8, { width: 152, ellipsis: true });
        y += rh;
      });

      // 3. Deposit Balances Summary Bar
      y += 18;
      doc
        .roundedRect(40, y, 248, 52, 6)
        .fillAndStroke(COLORS.primarySoft, COLORS.primary);
      doc
        .fillColor(COLORS.primary)
        .fontSize(7.5)
        .font('Helvetica-Bold')
        .text('SECURITY DEPOSIT BALANCE (HELD IN TRUST)', 52, y + 11);
      doc
        .fillColor(COLORS.headerBg)
        .fontSize(15)
        .font('Helvetica-Bold')
        .text(formatBdt(agreementData.security_balance ?? agreementData.security_deposit ?? 0), 52, y + 25);

      doc
        .roundedRect(307, y, 248, 52, 6)
        .fillAndStroke(COLORS.primarySoft, COLORS.primary);
      doc
        .fillColor(COLORS.primary)
        .fontSize(7.5)
        .font('Helvetica-Bold')
        .text(`ADVANCE RENT BALANCE (${agreementData.advance_months || 0} MO INITIAL)`, 319, y + 11);
      doc
        .fillColor(COLORS.headerBg)
        .fontSize(15)
        .font('Helvetica-Bold')
        .text(formatBdt(agreementData.advance_balance ?? 0), 319, y + 25);

      y += 70;

      // 4. Assigned Monthly Utilities Table
      doc
        .fillColor(COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('ASSIGNED MONTHLY UTILITIES', 40, y);

      y += 14;
      doc.rect(40, y, 515, 22).fill(COLORS.primarySoft);
      doc
        .strokeColor(COLORS.primary)
        .lineWidth(0.75)
        .moveTo(40, y + 22)
        .lineTo(555, y + 22)
        .stroke();

      doc
        .fillColor(COLORS.headerBg)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('UTILITY / BILL NAME', 50, y + 7)
        .text('BILLING TYPE', 235, y + 7)
        .text('EFFECTIVE RATE', 340, y + 7, { width: 100, align: 'right' })
        .text('FIXED SVC CHARGE', 450, y + 7, { width: 95, align: 'right' });
      y += 22;

      const bills = agreementData.bills || [];
      if (bills.length === 0) {
        doc.rect(40, y, 515, 24).fill(COLORS.white);
        doc.strokeColor(COLORS.border).lineWidth(0.5).rect(40, y, 515, 24).stroke();
        doc
          .fillColor(COLORS.muted)
          .fontSize(8.5)
          .font('Helvetica')
          .text('No separate monthly utility charges are currently assigned to this agreement.', 50, y + 8);
        y += 24;
      } else {
        bills.forEach((b, idx) => {
          if (y > 720) {
            doc.addPage();
            y = 50;
          }
          const rh = 22;
          doc.rect(40, y, 515, rh).fill(idx % 2 === 0 ? COLORS.white : COLORS.rowAlt);
          doc.strokeColor(COLORS.border).lineWidth(0.5).moveTo(40, y + rh).lineTo(555, y + rh).stroke();

          const effRate = b.override_amount !== null && b.override_amount !== undefined
            ? Number(b.override_amount)
            : Number(b.default_amount ?? b.rate ?? 0);
          const suffix = String(b.calc || '').toUpperCase() === 'METERED' ? '/unit' : '/mo';

          doc
            .fillColor(COLORS.dark)
            .fontSize(8.5)
            .font('Helvetica-Bold')
            .text(b.bill_name || b.name || 'Utility', 50, y + 7, { width: 175, ellipsis: true })
            .fillColor(COLORS.secondary)
            .font('Helvetica')
            .text(String(b.calc || 'FIXED').toUpperCase(), 235, y + 7)
            .fillColor(COLORS.dark)
            .font('Helvetica-Bold')
            .text(`${formatBdt(effRate)}${suffix}`, 340, y + 7, { width: 100, align: 'right' })
            .font('Helvetica')
            .text(formatBdt(b.fixed_service_charge || 0), 450, y + 7, { width: 95, align: 'right' });
          y += rh;
        });
      }

      // 5. Standard Clauses Note
      y += 18;
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      doc
        .roundedRect(40, y, 515, 48, 6)
        .fillAndStroke(COLORS.rowAlt, COLORS.border);
      doc
        .fillColor(COLORS.primary)
        .fontSize(7.5)
        .font('Helvetica-Bold')
        .text('STANDARD SUMMARY TERMS', 52, y + 9);
      doc
        .fillColor(COLORS.secondary)
        .fontSize(8)
        .font('Helvetica')
        .text(
          'This document summarizes the active digital tenancy terms recorded in HomeBase. Rent and assigned utility invoices are due monthly by the specified due day. Security deposit refunds are settled upon move-out inspection after adjusting any unpaid invoices or documented damages.',
          52,
          y + 21,
          { width: 491, lineGap: 2 }
        );
      y += 66;

      // 6. Signature Blocks
      drawSignatureBlocks(doc, y, {
        landlordName: agreementData.landlord_name || brandName,
        tenantName: agreementData.tenant_name,
      });

      drawFooters(
        doc,
        `Generated by ${brandName} • Official tenancy agreement summary • Ref: ${agrCode}`
      );

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

function generateMoveOutSettlementPdf(settlementData, stream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true,
      });

      doc.pipe(stream);

      const brandName = settlementData.workspace_name || 'HomeBase';
      const agrId = settlementData.agreement_id || settlementData.id;
      const agrCode = formatEntityId('agreement', agrId);
      const unitCode = settlementData.unit_id ? formatEntityId('unit', settlementData.unit_id) : '';
      const tenantCode = settlementData.tenant_id ? formatEntityId('tenant', settlementData.tenant_id) : '';
      const bldCode = settlementData.building_id ? formatEntityId('building', settlementData.building_id) : '';

      const buildingLine = [bldCode, settlementData.building_name, settlementData.building_address]
        .filter(Boolean)
        .join('  •  ');

      drawExecutiveHeader(doc, {
        brandName,
        buildingLine,
        docLabel: 'MOVE-OUT SETTLEMENT',
        docNo: agrCode,
        statusText: 'TERMINATED',
        statusColor: COLORS.crimson,
      });

      // 1. Parties & Move-Out Details
      const topY = 128;
      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('RESIDENT DETAILS', 40, topY);
      doc
        .fillColor(COLORS.dark)
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(`${tenantCode ? `${tenantCode} · ` : ''}${settlementData.tenant_name || '—'}`, 40, topY + 14, { width: 270, ellipsis: true });
      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(`Phone: ${settlementData.tenant_phone || 'N/A'}`, 40, topY + 32)
        .text(`Email: ${settlementData.tenant_email || 'N/A'}`, 40, topY + 46)
        .text(`National ID: ${settlementData.tenant_nid || 'Verified on file'}`, 40, topY + 60);

      doc
        .fillColor(COLORS.primary)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('MOVE-OUT SUMMARY', 330, topY);
      doc
        .fillColor(COLORS.dark)
        .fontSize(10.5)
        .font('Helvetica-Bold')
        .text(
          `${unitCode ? `${unitCode} · ` : ''}Unit ${settlementData.unit_no || '—'} (${settlementData.building_name || '—'})`,
          330,
          topY + 14,
          { width: 225, ellipsis: true }
        );
      doc
        .fillColor(COLORS.secondary)
        .fontSize(9)
        .font('Helvetica')
        .text(`Agreement: ${agrCode}`, 330, topY + 32)
        .text(`Move-Out Date: ${formatPdfDate(settlementData.move_out_date)}`, 330, topY + 46)
        .text(`Reason: ${settlementData.termination_reason || 'Lease terminated'}`, 330, topY + 60, { width: 225, ellipsis: true });

      // 2. Itemized Settlement Table
      let y = 224;
      doc
        .fillColor(COLORS.primary)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('ITEMIZED FINANCIAL SETTLEMENT', 40, y);

      y += 14;
      doc.rect(40, y, 515, 24).fill(COLORS.primarySoft);
      doc
        .strokeColor(COLORS.primary)
        .lineWidth(0.75)
        .moveTo(40, y + 24)
        .lineTo(555, y + 24)
        .stroke();

      doc
        .fillColor(COLORS.headerBg)
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('SETTLEMENT LINE ITEM', 50, y + 8)
        .text('TYPE', 325, y + 8)
        .text('AMOUNT (BDT)', 430, y + 8, { width: 115, align: 'right' });
      y += 24;

      const secHeld = Number(settlementData.security_deposit_held) || 0;
      const advBal = Number(settlementData.advance_rent_balance) || 0;
      const unpaidDed = Number(settlementData.unpaid_invoices_deducted) || 0;
      const dmgTotal = Number(settlementData.damages_claimed ?? settlementData.damages_deducted) || 0;
      const dmgItems = Array.isArray(settlementData.damages_items) ? settlementData.damages_items : [];

      const rows = [
        { label: 'Security Deposit Held', type: 'Credit (+)', amount: `+ ${formatBdt(secHeld)}`, color: COLORS.emerald },
        { label: 'Advance Rent Balance', type: 'Credit (+)', amount: `+ ${formatBdt(advBal)}`, color: COLORS.emerald },
        { label: 'Outstanding Unpaid Invoices Deducted', type: 'Deduction (-)', amount: `- ${formatBdt(unpaidDed)}`, color: unpaidDed > 0 ? COLORS.crimson : COLORS.secondary },
        { label: 'Damage / Cleaning Deductions', type: 'Deduction (-)', amount: `- ${formatBdt(dmgTotal)}`, color: dmgTotal > 0 ? COLORS.crimson : COLORS.secondary },
      ];

      rows.forEach((r, idx) => {
        const rh = 28;
        doc.rect(40, y, 515, rh).fill(idx % 2 === 0 ? COLORS.white : COLORS.rowAlt);
        doc.strokeColor(COLORS.border).lineWidth(0.5).moveTo(40, y + rh).lineTo(555, y + rh).stroke();

        doc
          .fillColor(COLORS.dark)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text(r.label, 50, y + 9, { width: 265 })
          .fillColor(COLORS.secondary)
          .fontSize(8.5)
          .font('Helvetica')
          .text(r.type, 325, y + 9, { width: 95 })
          .fillColor(r.color)
          .fontSize(9.5)
          .font('Helvetica-Bold')
          .text(r.amount, 430, y + 9, { width: 115, align: 'right' });
        y += rh;
      });

      // Optional damage sub-items breakdown
      if (dmgItems.length > 0) {
        y += 10;
        doc
          .fillColor(COLORS.muted)
          .fontSize(7.5)
          .font('Helvetica-Bold')
          .text('DAMAGE / CLEANING ITEM BREAKDOWN', 50, y);
        y += 12;
        dmgItems.forEach((item) => {
          if (y > 720) {
            doc.addPage();
            y = 50;
          }
          doc
            .fillColor(COLORS.secondary)
            .fontSize(8)
            .font('Helvetica')
            .text(`• ${sanitizePdfText(item.description || 'Deduction item')}`, 56, y, { width: 365, ellipsis: true })
            .fillColor(COLORS.crimson)
            .font('Helvetica-Bold')
            .text(formatBdt(item.amount || 0), 430, y, { width: 115, align: 'right' });
          y += 14;
        });
      }

      // 3. Final Outcome Hero Box
      y += 22;
      if (y > 680) {
        doc.addPage();
        y = 50;
      }
      const netRefund = Number(settlementData.net_refund_to_tenant) || 0;
      const balanceDue = Number(settlementData.balance_due_from_tenant) || 0;

      if (netRefund > 0) {
        doc.roundedRect(40, y, 515, 78, 8).fillAndStroke('#ECFDF5', COLORS.emerald);
        doc
          .fillColor(COLORS.emerald)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('NET REFUND TO TENANT', 58, y + 16);
        doc
          .fillColor(COLORS.headerBg)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text(formatBdt(netRefund), 58, y + 32);
        doc
          .fillColor(COLORS.secondary)
          .fontSize(8.5)
          .font('Helvetica')
          .text('Payable back to the departing resident after clearing dues and deductions.', 58, y + 58);
      } else if (balanceDue > 0) {
        doc.roundedRect(40, y, 515, 78, 8).fillAndStroke('#FEF2F2', COLORS.crimson);
        doc
          .fillColor(COLORS.crimson)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('FINAL BALANCE DUE FROM TENANT', 58, y + 16);
        doc
          .fillColor(COLORS.crimson)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text(formatBdt(balanceDue), 58, y + 32);
        doc
          .fillColor(COLORS.secondary)
          .fontSize(8.5)
          .font('Helvetica')
          .text('Remaining unpaid balance owed to property management after deposit adjustments.', 58, y + 58);
      } else {
        doc.roundedRect(40, y, 515, 78, 8).fillAndStroke(COLORS.primarySoft, COLORS.primary);
        doc
          .fillColor(COLORS.primary)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('SETTLED IN FULL — ZERO BALANCE DUE', 58, y + 16);
        doc
          .fillColor(COLORS.headerBg)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text(formatBdt(0), 58, y + 32);
        doc
          .fillColor(COLORS.secondary)
          .fontSize(8.5)
          .font('Helvetica')
          .text('All deposits, invoices, and deductions have been balanced to zero.', 58, y + 58);
      }

      y += 108;

      // 4. Signature Blocks
      drawSignatureBlocks(doc, y, {
        landlordName: settlementData.landlord_name || brandName,
        tenantName: settlementData.tenant_name,
      });

      drawFooters(
        doc,
        `Generated by ${brandName} • Official final move-out settlement statement • Ref: ${agrCode}`
      );

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateInvoicePdf,
  generateReceiptPdf,
  generateAgreementPdf,
  generateMoveOutSettlementPdf,
};
