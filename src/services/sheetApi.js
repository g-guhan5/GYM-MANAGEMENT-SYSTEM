import { DEFAULT_PLANS } from '../config/gymConfig';
import { addDaysYMD, getTodayYMD } from '../utils/dateUtils';
import { normalizePhone } from '../utils/idUtils';

const API_URL = import.meta.env.VITE_SHEET_API_URL || '';
const LOCAL_MEMBERS_KEY = 'saro_demo_members_v1';
const LOCAL_PLANS_KEY = 'saro_demo_plans_v1';

export function isDemoMode() {
  return !API_URL || API_URL.includes('YOUR_DEPLOYMENT_ID');
}

function getSeedMembers() {
  const today = getTodayYMD();
  return [
    {
      Txn_ID: 'TXN-2026-001',
      Member_ID: 'GYM-1001',
      Name: 'Arjun Kumar',
      Phone: '9876543210',
      Email: 'arjun@example.com',
      Plan_Name: 'Quarterly',
      Amount: 2700,
      Join_Date: addDaysYMD(today, -88),
      Expiry_Date: addDaysYMD(today, 2),
      Payment_Status: 'Paid',
      Payment_Mode: 'UPI',
      Receipt_URL: `${window.location.origin}/bill/TXN-2026-001`,
      Created_At: new Date(Date.now() - 88 * 86400000).toISOString(),
      Notes: 'Morning batch',
    },
    {
      Txn_ID: 'TXN-2026-002',
      Member_ID: 'GYM-1002',
      Name: 'Priya Nair',
      Phone: '9840011223',
      Email: '',
      Plan_Name: 'Monthly',
      Amount: 1000,
      Join_Date: addDaysYMD(today, -30),
      Expiry_Date: today,
      Payment_Status: 'Paid',
      Payment_Mode: 'Cash',
      Receipt_URL: `${window.location.origin}/bill/TXN-2026-002`,
      Created_At: new Date(Date.now() - 30 * 86400000).toISOString(),
      Notes: '',
    },
    {
      Txn_ID: 'TXN-2026-003',
      Member_ID: 'GYM-1003',
      Name: 'Vikram Singh',
      Phone: '9790055443',
      Email: 'vikram@example.com',
      Plan_Name: 'Monthly',
      Amount: 1000,
      Join_Date: today,
      Expiry_Date: addDaysYMD(today, 30),
      Payment_Status: 'Pending',
      Payment_Mode: 'UPI',
      Receipt_URL: '',
      Created_At: new Date().toISOString(),
      Notes: 'Desk QR registration',
    },
    {
      Txn_ID: 'TXN-2026-004',
      Member_ID: 'GYM-1004',
      Name: 'Karthik Raj',
      Phone: '9123456789',
      Email: '',
      Plan_Name: 'Half-Yearly',
      Amount: 5000,
      Join_Date: addDaysYMD(today, -185),
      Expiry_Date: addDaysYMD(today, -5),
      Payment_Status: 'Paid',
      Payment_Mode: 'Card',
      Receipt_URL: `${window.location.origin}/bill/TXN-2026-004`,
      Created_At: new Date(Date.now() - 185 * 86400000).toISOString(),
      Notes: 'Needs follow-up',
    },
  ];
}

function readLocalMembers() {
  const raw = localStorage.getItem(LOCAL_MEMBERS_KEY);
  if (!raw) {
    const seed = getSeedMembers();
    localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(seed));
    return seed;
  }
  return JSON.parse(raw);
}

function writeLocalMembers(members) {
  localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(members));
}

function readLocalPlans() {
  const raw = localStorage.getItem(LOCAL_PLANS_KEY);
  if (!raw) {
    localStorage.setItem(LOCAL_PLANS_KEY, JSON.stringify(DEFAULT_PLANS));
    return DEFAULT_PLANS;
  }
  return JSON.parse(raw);
}

async function postToAppsScript(payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchAllData() {
  if (isDemoMode()) {
    return {
      success: true,
      demo: true,
      members: readLocalMembers(),
      plans: readLocalPlans(),
    };
  }
  const res = await fetch(`${API_URL}?action=getAll`);
  if (!res.ok) throw new Error(`Failed to load sheet data (${res.status})`);
  return res.json();
}

export async function fetchPlans() {
  if (isDemoMode()) {
    return { success: true, demo: true, plans: readLocalPlans() };
  }
  const res = await fetch(`${API_URL}?action=getPlans`);
  if (!res.ok) throw new Error(`Failed to load plans (${res.status})`);
  return res.json();
}

export async function fetchBillByTxnId(txnId) {
  if (isDemoMode()) {
    const members = readLocalMembers();
    const bill = members.find(
      (m) => String(m.Txn_ID).toLowerCase() === String(txnId).toLowerCase()
    );
    return bill
      ? { success: true, demo: true, bill }
      : { success: false, message: 'Transaction not found' };
  }
  const res = await fetch(`${API_URL}?action=getBill&txnId=${encodeURIComponent(txnId)}`);
  if (!res.ok) throw new Error(`Failed to fetch bill (${res.status})`);
  return res.json();
}

export async function registerMember(data) {
  if (isDemoMode()) {
    const members = readLocalMembers();
    const phoneNorm = normalizePhone(data.Phone);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;

    // 24-hour Duplicate Pending Guard in demo mode
    const existing = [...members].reverse().find((m) => {
      const created = new Date(m.Created_At).getTime();
      return (
        normalizePhone(m.Phone) === phoneNorm &&
        m.Payment_Status === 'Pending' &&
        !Number.isNaN(created) &&
        created >= cutoff
      );
    });

    if (existing) {
      return {
        success: true,
        duplicate: true,
        message: 'Existing pending registration found',
        data: existing,
      };
    }

    members.push(data);
    writeLocalMembers(members);
    return { success: true, duplicate: false, data };
  }

  return postToAppsScript({ action: 'register', data });
}

export async function addOrRenewMember(data, action = 'addMember') {
  if (isDemoMode()) {
    const members = readLocalMembers();
    members.push(data);
    writeLocalMembers(members);
    return { success: true, data };
  }
  return postToAppsScript({ action, data });
}

export async function markTransactionPaid({ txnId, paymentMode, receiptUrl }) {
  if (isDemoMode()) {
    const members = readLocalMembers();
    const idx = members.findIndex(
      (m) => String(m.Txn_ID).toLowerCase() === String(txnId).toLowerCase()
    );
    if (idx === -1) return { success: false, message: 'Transaction not found' };

    members[idx] = {
      ...members[idx],
      Payment_Status: 'Paid',
      Payment_Mode: paymentMode,
      Receipt_URL: receiptUrl,
    };
    writeLocalMembers(members);
    return { success: true, data: members[idx] };
  }

  return postToAppsScript({
    action: 'markPaid',
    txnId,
    paymentMode,
    receiptUrl,
  });
}

