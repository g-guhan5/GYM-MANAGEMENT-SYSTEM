export function generateMemberId(existingMembers = []) {
  const nums = existingMembers
    .map((m) => {
      const match = String(m.Member_ID || '').match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => n > 0);

  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1001;
  return `GYM-${next}`;
}

export function generateTxnId(existingMembers = []) {
  const year = new Date().getFullYear();
  const prefix = `TXN-${year}-`;
  const nums = existingMembers
    .map((m) => {
      const str = String(m.Txn_ID || '');
      if (!str.startsWith(prefix)) return 0;
      const num = parseInt(str.replace(prefix, ''), 10);
      return Number.isNaN(num) ? 0 : num;
    })
    .filter((n) => n > 0);

  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function buildUpiLink({ upiId, gymName, amount, txnId }) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: gymName,
    am: String(amount),
    cu: 'INR',
    tn: txnId ? `Gym Fee ${txnId}` : 'Gym Membership',
  });
  return `upi://pay?${params.toString()}`;
}

