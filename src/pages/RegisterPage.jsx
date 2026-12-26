import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Dumbbell,
  CheckCircle2,
  Smartphone,
  MessageCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { DEFAULT_PLANS, GYM_CONFIG } from '../config/gymConfig';
import { fetchAllData, registerMember } from '../services/sheetApi';
import { addDaysYMD, formatDisplayDate, getTodayYMD } from '../utils/dateUtils';
import {
  buildUpiLink,
  generateMemberId,
  generateTxnId,
  normalizePhone,
} from '../utils/idUtils';
import { buildWelcomeWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsappUtils';

export default function RegisterPage() {
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [existingMembers, setExistingMembers] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPlanName, setSelectedPlanName] = useState(DEFAULT_PLANS[0].Plan_Name);
  const [paymentMode, setPaymentMode] = useState('UPI');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { data, duplicate }

  useEffect(() => {
    let active = true;
    fetchAllData()
      .then((res) => {
        if (!active) return;
        if (res.plans && res.plans.length > 0) {
          setPlans(res.plans);
          setSelectedPlanName(res.plans[0].Plan_Name);
        }
        if (res.members) {
          setExistingMembers(res.members);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_PLANS silently
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentPlan =
    plans.find((p) => p.Plan_Name === selectedPlanName) || plans[0] || DEFAULT_PLANS[0];
  const joinDate = getTodayYMD();
  const expiryDate = addDaysYMD(joinDate, currentPlan.Duration_Days || 30);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = normalizePhone(phone);
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit WhatsApp mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        Txn_ID: generateTxnId(existingMembers),
        Member_ID: generateMemberId(existingMembers),
        Name: name.trim(),
        Phone: cleanPhone,
        Email: email.trim(),
        Plan_Name: currentPlan.Plan_Name,
        Amount: Number(currentPlan.Price),
        Join_Date: joinDate,
        Expiry_Date: expiryDate,
        Payment_Status: 'Pending',
        Payment_Mode: paymentMode,
        Receipt_URL: '',
        Created_At: new Date().toISOString(),
        Notes: 'Desk QR Registration',
      };

      const res = await registerMember(payload);
      if (!res.success) {
        throw new Error(res.message || 'Registration failed');
      }
      setResult({
        data: res.data || payload,
        duplicate: Boolean(res.duplicate),
      });
    } catch (err) {
      setError(err.message || 'Unable to submit registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    const member = result.data;
    const upiUrl = buildUpiLink({
      upiId: GYM_CONFIG.UPI_ID,
      gymName: GYM_CONFIG.GYM_NAME,
      amount: member.Amount,
      txnId: member.Txn_ID,
    });
    const waUrl = buildWhatsAppUrl(member.Phone, buildWelcomeWhatsAppMessage(member));

    return (
      <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
        <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-white">
              {result.duplicate ? 'Welcome Back!' : 'Registration Saved!'}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {GYM_CONFIG.GYM_NAME} • Member ID:{' '}
              <span className="font-bold text-emerald-400">{member.Member_ID}</span>
            </p>
          </div>

          {result.duplicate && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                You already registered today—here is your existing payment QR for{' '}
                <strong>{member.Txn_ID}</strong>.
              </span>
            </div>
          )}

          <div className="mt-5 rounded-2xl bg-white p-5 text-center text-slate-900">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Scan & Pay via Any UPI App
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">
              ₹{Number(member.Amount).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500">
              {member.Plan_Name} • Valid till {formatDisplayDate(member.Expiry_Date)}
            </p>

            <div className="my-4 flex justify-center">
              <QRCodeSVG value={upiUrl} size={190} level="H" includeMargin />
            </div>

            <p className="text-[11px] font-medium text-slate-500">
              UPI ID: <span className="font-bold text-slate-800">{GYM_CONFIG.UPI_ID}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Txn Ref: {member.Txn_ID}</p>
          </div>

          <div className="mt-5 space-y-3">
            <a
              href={upiUrl}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <Smartphone className="h-4 w-4" />
              Open UPI App & Pay ₹{member.Amount}
            </a>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-emerald-400 transition hover:bg-slate-700"
            >
              <MessageCircle className="h-4 w-4" />
              Send Details to My WhatsApp
            </a>

            <button
              type="button"
              onClick={() => {
                setResult(null);
                setName('');
                setPhone('');
                setEmail('');
              }}
              className="flex w-full items-center justify-center gap-1.5 pt-2 text-xs font-medium text-slate-400 hover:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Register Another Member
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Dumbbell className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white">{GYM_CONFIG.GYM_NAME}</h1>
            <p className="text-xs text-slate-400">New Member Registration</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-500/15 px-3 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Karthik Raja"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              WhatsApp Mobile Number (10 digits) *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Select Membership Plan *
            </label>
            <select
              value={selectedPlanName}
              onChange={(e) => setSelectedPlanName(e.target.value)}
              disabled={loadingPlans}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {plans.map((p) => (
                <option key={p.Plan_Name} value={p.Plan_Name}>
                  {p.Plan_Name} — ₹{p.Price} ({p.Duration_Days} Days)
                </option>
              ))}
            </select>
          </div>

          {/* Auto-calculated Plan Summary */}
          <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-3.5 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span>Plan Fee</span>
              <span className="text-base font-extrabold text-emerald-400">
                ₹{Number(currentPlan.Price).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-slate-400">
              <span>Validity</span>
              <span>
                {formatDisplayDate(joinDate)} → {formatDisplayDate(expiryDate)}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Preferred Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['UPI', 'Cash', 'Card'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                    paymentMode === mode
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500 disabled:opacity-60"
          >
            {submitting ? 'Generating Payment QR...' : 'Submit & Get UPI Payment QR'}
          </button>
        </form>
      </div>
    </div>
  );
}

