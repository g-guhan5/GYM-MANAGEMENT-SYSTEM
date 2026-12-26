import { jsPDF } from 'jspdf';
import { GYM_CONFIG } from '../config/gymConfig';
import { formatDisplayDate } from './dateUtils';

export function generateReceiptPdf(bill) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 18;

  // Header Banner (Black + Orange)
  doc.setFillColor(9, 9, 11); // zinc-950 / black
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(249, 115, 22); // orange-500 accent bar
  doc.rect(0, 42, pageWidth, 1.5, 'F');

  doc.setTextColor(249, 115, 22); // orange-500
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(GYM_CONFIG.GYM_NAME, 16, y);

  y += 7;
  doc.setTextColor(228, 228, 231); // zinc-200
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(GYM_CONFIG.ADDRESS, 16, y);

  y += 5;
  doc.text(`Phone: ${GYM_CONFIG.PHONE}  |  UPI: ${GYM_CONFIG.UPI_ID}`, 16, y);

  // Receipt Title Badge
  doc.setFillColor(249, 115, 22); // orange-500
  doc.roundedRect(pageWidth - 62, 12, 46, 14, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PAYMENT RECEIPT', pageWidth - 39, 20.5, { align: 'center' });

  // Transaction & Status Row
  y = 54;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Receipt No: ${bill.Txn_ID}`, 16, y);
  doc.text(`Status: ${bill.Payment_Status}`, pageWidth - 16, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Issued Date: ${formatDisplayDate(bill.Join_Date)}`, 16, y);
  doc.text(`Member ID: ${bill.Member_ID}`, pageWidth - 16, y, { align: 'right' });

  // Divider
  y += 6;
  doc.setDrawColor(226, 232, 240);
  doc.line(16, y, pageWidth - 16, y);

  // Member Details Box
  y += 10;
  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(16, y, pageWidth - 32, 34, 3, 3, 'FD');

  doc.setTextColor(234, 88, 12); // orange-600
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('BILLED TO', 22, y + 8);

  doc.setTextColor(9, 9, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Name: ${bill.Name}`, 22, y + 16);
  doc.text(`Phone: ${bill.Phone}`, 22, y + 23);
  if (bill.Email) {
    doc.text(`Email: ${bill.Email}`, 22, y + 30);
  }

  // Plan Table
  y += 44;
  doc.setFillColor(9, 9, 11); // black
  doc.rect(16, y, pageWidth - 32, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('MEMBERSHIP PLAN', 22, y + 6.5);
  doc.text('VALIDITY', 105, y + 6.5);
  doc.text('MODE', 148, y + 6.5);
  doc.text('AMOUNT', pageWidth - 22, y + 6.5, { align: 'right' });

  y += 10;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.rect(16, y, pageWidth - 32, 14, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(String(bill.Plan_Name || ''), 22, y + 8.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${formatDisplayDate(bill.Join_Date)} - ${formatDisplayDate(bill.Expiry_Date)}`,
    105,
    y + 8.5
  );
  doc.text(String(bill.Payment_Mode || 'UPI'), 148, y + 8.5);

  doc.setFont('helvetica', 'bold');
  doc.text(`Rs. ${Number(bill.Amount || 0).toLocaleString('en-IN')}`, pageWidth - 22, y + 8.5, {
    align: 'right',
  });

  // Total Box
  y += 22;
  doc.setFillColor(255, 247, 237); // orange-50
  doc.setDrawColor(253, 186, 116); // orange-300
  doc.roundedRect(pageWidth - 88, y, 72, 14, 2, 2, 'FD');
  doc.setTextColor(194, 65, 12); // orange-700
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TOTAL PAID:', pageWidth - 82, y + 9);
  doc.text(`Rs. ${Number(bill.Amount || 0).toLocaleString('en-IN')}`, pageWidth - 22, y + 9, {
    align: 'right',
  });

  // Notes if any
  if (bill.Notes) {
    y += 24;
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text(`Notes: ${bill.Notes}`, 16, y);
  }

  // Terms & Conditions
  y = Math.max(y + 24, 210);
  doc.setDrawColor(226, 232, 240);
  doc.line(16, y, pageWidth - 16, y);

  y += 8;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Terms & Conditions:', 16, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  GYM_CONFIG.TERMS.forEach((term, idx) => {
    doc.text(`${idx + 1}. ${term}`, 16, y + 6 + idx * 5);
  });

  // Footer
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Thank you for training with ${GYM_CONFIG.GYM_NAME}! This is a computer-generated receipt.`,
    pageWidth / 2,
    282,
    { align: 'center' }
  );

  doc.save(`${bill.Txn_ID}_${String(bill.Name || 'Receipt').replace(/\s+/g, '_')}.pdf`);
}

