const PDFDocument = require('pdfkit');

function generateInvoicePdf(invoice, stream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true,
      });

      doc.pipe(stream);

      // Colors
      const primaryColor = '#1e3a8a'; // Deep blue
      const secondaryColor = '#475569'; // Slate
      const borderColor = '#e2e8f0'; // Light gray
      const darkColor = '#0f172a';

      // 1. Header Banner
      doc
        .fillColor(primaryColor)
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('APARTMENT MANAGEMENT SYSTEM', 40, 40);

      doc
        .fillColor(secondaryColor)
        .fontSize(9)
        .font('Helvetica')
        .text(`${invoice.building_name} • ${invoice.building_address}`, 40, 65)
        .text(`Owner / Management Workspace`, 40, 78);

      // Top Right: Invoice Details
      doc
        .fillColor(darkColor)
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('INVOICE', 380, 40, { align: 'right' });

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor(primaryColor)
        .text(invoice.invoice_no, 380, 62, { align: 'right' });

      // Status Pill
      const statusColor =
        invoice.status === 'PAID'
          ? '#16a34a'
          : invoice.status === 'PARTIAL'
          ? '#d97706'
          : invoice.status === 'CANCELLED'
          ? '#64748b'
          : '#dc2626';

      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor(statusColor)
        .text(`STATUS: ${invoice.status}`, 380, 78, { align: 'right' });

      // Dividing Line
      doc
        .strokeColor(borderColor)
        .lineWidth(1)
        .moveTo(40, 100)
        .lineTo(555, 100)
        .stroke();

      // 2. Billing & Tenant Info Box
      const topY = 115;

      // Left Column: Tenant
      doc
        .fillColor(secondaryColor)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('BILLED TO / TENANT', 40, topY);

      doc
        .fillColor(darkColor)
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(invoice.tenant_name, 40, topY + 14);

      doc
        .fillColor(secondaryColor)
        .fontSize(9)
        .font('Helvetica')
        .text(`Phone: ${invoice.tenant_phone}`, 40, topY + 30)
        .text(`Email: ${invoice.tenant_email || 'N/A'}`, 40, topY + 44)
        .text(`National ID: ${invoice.tenant_nid || 'Verified on file'}`, 40, topY + 58);

      // Right Column: Property & Dates
      doc
        .fillColor(secondaryColor)
        .fontSize(8)
        .font('Helvetica-Bold')
        .text('PROPERTY & LEASE DETAILS', 340, topY);

      doc
        .fillColor(darkColor)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`Unit ${invoice.unit_no} (${invoice.building_name})`, 340, topY + 14);

      doc
        .fillColor(secondaryColor)
        .fontSize(9)
        .font('Helvetica')
        .text(`Billing Month: ${invoice.billing_month ? String(invoice.billing_month).slice(0, 7) : 'N/A'}`, 340, topY + 30)
        .text(`Issue Date: ${new Date(invoice.issue_date).toLocaleDateString()}`, 340, topY + 44)
        .text(`Payment Due Date: ${new Date(invoice.due_date).toLocaleDateString()}`, 340, topY + 58);

      // 3. Line Items Table Header
      let tableY = 205;

      doc
        .rect(40, tableY, 515, 22)
        .fill('#f8fafc');

      doc
        .strokeColor(borderColor)
        .lineWidth(1)
        .rect(40, tableY, 515, 22)
        .stroke();

      doc
        .fillColor(darkColor)
        .fontSize(9)
        .font('Helvetica-Bold')
        .text('Category', 50, tableY + 6)
        .text('Description / Consumption', 130, tableY + 6)
        .text('Qty', 340, tableY + 6, { width: 40, align: 'right' })
        .text('Rate', 390, tableY + 6, { width: 70, align: 'right' })
        .text('Total (BDT)', 470, tableY + 6, { width: 75, align: 'right' });

      tableY += 22;

      // Line Items Rows
      const items = invoice.items || [];
      items.forEach((item, index) => {
        const rowHeight = 22;
        const isEven = index % 2 === 0;

        if (isEven) {
          doc.rect(40, tableY, 515, rowHeight).fill('#ffffff');
        } else {
          doc.rect(40, tableY, 515, rowHeight).fill('#f1f5f9');
        }

        doc
          .strokeColor(borderColor)
          .lineWidth(0.5)
          .rect(40, tableY, 515, rowHeight)
          .stroke();

        doc
          .fillColor(darkColor)
          .fontSize(8.5)
          .font('Helvetica')
          .text(item.item_type, 50, tableY + 6, { width: 75, ellipsis: true })
          .text(item.description, 130, tableY + 6, { width: 200, ellipsis: true })
          .text(String(Number(item.quantity).toFixed(0)), 340, tableY + 6, { width: 40, align: 'right' })
          .text(Number(item.unit_price).toFixed(2), 390, tableY + 6, { width: 70, align: 'right' })
          .font('Helvetica-Bold')
          .text(Number(item.amount).toFixed(2), 470, tableY + 6, { width: 75, align: 'right' });

        tableY += rowHeight;
      });

      // 4. Financial Totals Box
      tableY += 15;

      const subtotal = Number(invoice.subtotal) || 0;
      const lateFee = Number(invoice.late_fee) || 0;
      const discount = Number(invoice.discount) || 0;
      const total = Number(invoice.total) || 0;
      const paid = Number(invoice.paid_amount) || 0;
      const due = Math.max(0, total - paid);

      const summaryX = 350;
      const summaryWidth = 195;

      doc
        .strokeColor(borderColor)
        .lineWidth(1)
        .rect(summaryX, tableY, summaryWidth, 100)
        .fillAndStroke('#f8fafc', borderColor);

      let sumLineY = tableY + 8;

      doc
        .fillColor(secondaryColor)
        .fontSize(9)
        .font('Helvetica')
        .text('Subtotal:', summaryX + 10, sumLineY)
        .text(`BDT ${subtotal.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });

      if (lateFee > 0) {
        sumLineY += 15;
        doc
          .fillColor('#dc2626')
          .text('Late Fee:', summaryX + 10, sumLineY)
          .text(`+ BDT ${lateFee.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });
      }

      if (discount > 0) {
        sumLineY += 15;
        doc
          .fillColor('#16a34a')
          .text('Discount:', summaryX + 10, sumLineY)
          .text(`- BDT ${discount.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });
      }

      sumLineY += 16;
      doc
        .strokeColor(borderColor)
        .lineWidth(0.5)
        .moveTo(summaryX + 10, sumLineY)
        .lineTo(summaryX + summaryWidth - 10, sumLineY)
        .stroke();

      sumLineY += 6;
      doc
        .fillColor(darkColor)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Total Invoiced:', summaryX + 10, sumLineY)
        .text(`BDT ${total.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });

      sumLineY += 16;
      doc
        .fillColor('#16a34a')
        .fontSize(9)
        .font('Helvetica')
        .text('Amount Paid:', summaryX + 10, sumLineY)
        .text(`BDT ${paid.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });

      sumLineY += 16;
      doc
        .fillColor(primaryColor)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Balance Due:', summaryX + 10, sumLineY)
        .text(`BDT ${due.toFixed(2)}`, summaryX + 90, sumLineY, { width: 95, align: 'right' });

      // 5. Payment Receipts History (if any)
      if (invoice.payments && invoice.payments.length > 0) {
        let payY = Math.max(tableY + 120, sumLineY + 30);

        doc
          .fillColor(secondaryColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('PAYMENT RECEIPTS RECORDED', 40, payY);

        payY += 14;

        invoice.payments.forEach((p) => {
          doc
            .fontSize(8)
            .font('Helvetica')
            .fillColor(darkColor)
            .text(
              `Receipt #${p.receipt_no} • Paid on ${new Date(p.paid_on).toLocaleDateString()} • Method: ${p.method} • Amount: BDT ${Number(p.amount).toFixed(2)}${p.is_void ? ' (VOIDED)' : ''}`,
              40,
              payY
            );
          payY += 12;
        });
      }

      // 6. Footer on all pages
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .strokeColor(borderColor)
          .lineWidth(0.5)
          .moveTo(40, 790)
          .lineTo(555, 790)
          .stroke();

        doc
          .fillColor('#94a3b8')
          .fontSize(8)
          .font('Helvetica')
          .text('This is a computer-generated invoice and requires no physical seal or signature.', 40, 798)
          .text(`Page ${i + 1} of ${range.count}`, 470, 798, { width: 85, align: 'right' });
      }

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateInvoicePdf };
