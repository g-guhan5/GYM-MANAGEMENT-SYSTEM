import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Dumbbell,
  CheckCircle2,
  Smartphone,
  MessageCircle,
  AlertCircle,
  RefreshCw,
  Sun,
  Moon,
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
import {
  applyTheme,
  getInitialTheme,
  getSavedTheme,
  saveThemePreference,
} from '../utils/themeUtils';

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
  const [theme, setTheme] = useState(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      if (!getSavedTheme()) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveThemePreference(next);
  };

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

  const themeToggleBtn = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="click-3d fixed top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/35 bg-white text-orange-600 shadow-sm hover:bg-orange-50 dark:bg-zinc-900 dark:text-orange-400 dark:hover:bg-zinc-800"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );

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
      <div className="min-h-screen bg-white px-4 py-8 text-slate-900 transition-colors duration-200 dark:bg-black dark:text-white">
        {themeToggleBtn}
        <div className="card-3d mx-auto w-full max-w-md rounded-3xl p-6">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-600 ring-1 ring-orange-500/30 dark:text-orange-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {result.duplicate ? 'Welcome Back!' : 'Registration Saved!'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              {GYM_CONFIG.GYM_NAME} • Member ID:{' '}
              <span className="font-bold text-orange-600 dark:text-orange-400">
                {member.Member_ID}
              </span>
            </p>
          </div>

          {result.duplicate && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                You already registered today—here is your existing payment QR for{' '}
                <strong>{member.Txn_ID}</strong>.
              </span>
            </div>
          )}

          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-900 shadow-sm dark:border-zinc-800">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Scan & Pay via Any UPI App
            </p>
            <p className="mt-1 text-2xl font-extrabold text-orange-600">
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
              className="click-3d flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-4 py-3 text-sm font-bold text-white shadow-md hover:from-orange-400 hover:to-orange-500"
            >
              <Smartphone className="h-4 w-4" />
              Open UPI App & Pay ₹{member.Amount}
            </a>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="click-3d flex w-full items-center justify-center gap-2 rounded-xl border border-orange-500/35 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 dark:bg-zinc-900 dark:text-orange-400 dark:hover:bg-zinc-800"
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
              className="flex w-full items-center justify-center gap-1.5 pt-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Register Another Member
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder-zinc-500';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300';

  return (
    <div className="min-h-screen bg-white px-4 py-8 text-slate-900 transition-colors duration-200 dark:bg-black dark:text-white">
      {themeToggleBtn}
      <div className="card-3d mx-auto w-full max-w-md rounded-3xl p-6">
        <div className="mb-6 flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-zinc-800">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-950/30 ring-1 ring-orange-400/50">
            <Dumbbell className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {GYM_CONFIG.GYM_NAME}
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">New Member Registration</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Saravanan"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className={labelClass}>WhatsApp Mobile Number (10 digits) *</label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className={labelClass}>Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Select Membership Plan *</label>
            <select
              value={selectedPlanName}
              onChange={(e) => setSelectedPlanName(e.target.value)}
              disabled={loadingPlans}
              className={inputClass}
            >
              {plans.map((p) => (
                <option
                  key={p.Plan_Name}
                  value={p.Plan_Name}
                  className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white"
                >
                  {p.Plan_Name} — ₹{p.Price} ({p.Duration_Days} Days)
                </option>
              ))}
            </select>
          </div>

          {/* Auto-calculated Plan Summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/80">
            <div className="flex items-center justify-between text-slate-700 dark:text-zinc-300">
              <span>Plan Fee</span>
              <span className="text-base font-extrabold text-orange-600 dark:text-orange-400">
                ₹{Number(currentPlan.Price).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span>Validity</span>
              <span>
                {formatDisplayDate(joinDate)} → {formatDisplayDate(expiryDate)}
              </span>
            </div>
          </div>

          <div>
            <label className={labelClass}>Preferred Payment Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {['UPI', 'Cash', 'Card'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`click-3d rounded-xl border py-2.5 text-xs font-bold transition ${
                    paymentMode === mode
                      ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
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
            className="click-3d mt-2 w-full rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg transition hover:from-orange-400 hover:to-orange-500 disabled:opacity-60"
          >
            {submitting ? 'Generating Payment QR...' : 'Submit & Get UPI Payment QR'}
          </button>
        </form>
      </div>
    </div>
  );
}

