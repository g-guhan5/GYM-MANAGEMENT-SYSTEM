import { useState } from 'react';
import { X } from 'lucide-react';
import { addDaysYMD, getTodayYMD } from '../utils/dateUtils';
import { generateMemberId, generateTxnId, normalizePhone } from '../utils/idUtils';

export default function MemberFormModal({
  mode = 'add', // 'add' | 'renew'
  initialMember = null,
  plans = [],
  existingMembers = [],
  onClose,
  onSave,
}) {
  const isRenew = mode === 'renew' && initialMember;
  const defaultPlan =
    plans.find((p) => p.Plan_Name === initialMember?.Plan_Name) || plans[0] || {};

  const [name, setName] = useState(isRenew ? initialMember.Name : '');
  const [phone, setPhone] = useState(isRenew ? initialMember.Phone : '');
  const [email, setEmail] = useState(isRenew ? initialMember.Email || '' : '');
  const [planName, setPlanName] = useState(defaultPlan.Plan_Name || '');
  const [amount, setAmount] = useState(defaultPlan.Price || '');
  const [joinDate, setJoinDate] = useState(getTodayYMD());
  const [expiryDate, setExpiryDate] = useState(
    addDaysYMD(getTodayYMD(), defaultPlan.Duration_Days || 30)
  );
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePlanChange = (selectedName) => {
    setPlanName(selectedName);
    const found = plans.find((p) => p.Plan_Name === selectedName);
    if (found) {
      setAmount(found.Price);
      setExpiryDate(addDaysYMD(joinDate, found.Duration_Days));
    }
  };

  const handleJoinDateChange = (newJoin) => {
    setJoinDate(newJoin);
    const found = plans.find((p) => p.Plan_Name === planName);
    if (found) {
      setExpiryDate(addDaysYMD(newJoin, found.Duration_Days));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = normalizePhone(phone);
    if (!name.trim()) {
      setError('Member name is required.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit WhatsApp phone number.');
      return;
    }

    setSaving(true);
    try {
      const txnId = generateTxnId(existingMembers);
      const memberId = isRenew
        ? initialMember.Member_ID
        : generateMemberId(existingMembers);
      const receiptUrl =
        paymentStatus === 'Paid' ? `${window.location.origin}/bill/${txnId}` : '';

      const payload = {
        Txn_ID: txnId,
        Member_ID: memberId,
        Name: name.trim(),
        Phone: cleanPhone,
        Email: email.trim(),
        Plan_Name: planName,
        Amount: Number(amount || 0),
        Join_Date: joinDate,
        Expiry_Date: expiryDate,
        Payment_Status: paymentStatus,
        Payment_Mode: paymentMode,
        Receipt_URL: receiptUrl,
        Created_At: new Date().toISOString(),
        Notes: notes.trim() || (isRenew ? 'Renewal' : 'Manual Entry'),
      };

      await onSave(payload, isRenew ? 'renew' : 'addMember');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save record');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none read-only:bg-slate-100 read-only:text-slate-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder-zinc-500 dark:read-only:bg-zinc-900 dark:read-only:text-zinc-400';
  const selectClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white';
  const optionClass = 'bg-white text-slate-900 dark:bg-zinc-900 dark:text-white';
  const labelClass = 'mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-orange-500/30 dark:bg-zinc-900 dark:text-zinc-100">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {isRenew ? `Renew Membership (${initialMember.Member_ID})` : 'Add Member / Manual Entry'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {isRenew
                ? 'Appends a new transaction row while keeping history intact.'
                : 'Creates a new member transaction in Google Sheets.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="click-3d rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                readOnly={Boolean(isRenew)}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>WhatsApp Phone *</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                readOnly={Boolean(isRenew)}
                placeholder="10-digit mobile"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Plan *</label>
              <select
                value={planName}
                onChange={(e) => handlePlanChange(e.target.value)}
                className={selectClass}
              >
                {plans.map((p) => (
                  <option key={p.Plan_Name} value={p.Plan_Name} className={optionClass}>
                    {p.Plan_Name} (₹{p.Price} / {p.Duration_Days}d)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Amount (₹) *</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Join / Start Date</label>
              <input
                type="date"
                value={joinDate}
                onChange={(e) => handleJoinDateChange(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Payment Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className={selectClass}
              >
                <option value="Paid" className={optionClass}>
                  Paid
                </option>
                <option value="Pending" className={optionClass}>
                  Pending
                </option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className={selectClass}
              >
                <option value="UPI" className={optionClass}>
                  UPI
                </option>
                <option value="Cash" className={optionClass}>
                  Cash
                </option>
                <option value="Card" className={optionClass}>
                  Card
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Evening batch, PT included"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="click-3d rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="click-3d rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-orange-400 hover:to-orange-500 disabled:opacity-60"
            >
              {saving ? 'Saving...' : isRenew ? 'Confirm Renewal' : 'Save Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

