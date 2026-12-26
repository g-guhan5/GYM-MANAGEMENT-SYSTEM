import { GYM_CONFIG } from '../config/gymConfig';
import { normalizePhone } from './idUtils';

export function buildWhatsAppUrl(phone, message) {
  const clean = normalizePhone(phone);
  if (!clean) return '#';
  const encoded = encodeURIComponent(message);
  return `https://wa.me/91${clean}?text=${encoded}`;
}

export function buildWelcomeWhatsAppMessage(member) {
  return (
    `Welcome to *${GYM_CONFIG.GYM_NAME}*, ${member.Name}! 🏋️\n\n` +
    `• Member ID: *${member.Member_ID}*\n` +
    `• Txn ID: *${member.Txn_ID}*\n` +
    `• Plan: *${member.Plan_Name}* (₹${member.Amount})\n` +
    `• Valid: ${member.Join_Date} to ${member.Expiry_Date}\n\n` +
    `Please complete your payment of *₹${member.Amount}* via UPI (${GYM_CONFIG.UPI_ID}) or at the front desk.`
  );
}

export function buildPaidReceiptWhatsAppMessage(member, receiptUrl) {
  return (
    `✅ *Payment Confirmed — ${GYM_CONFIG.GYM_NAME}*\n\n` +
    `Hi ${member.Name}, we have received *₹${member.Amount}* via *${member.Payment_Mode}*.\n` +
    `• Member ID: *${member.Member_ID}*\n` +
    `• Plan: *${member.Plan_Name}*\n` +
    `• Valid Till: *${member.Expiry_Date}*\n\n` +
    `📄 View / Download Digital Receipt:\n${receiptUrl}`
  );
}

