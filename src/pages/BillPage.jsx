import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Dumbbell,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { GYM_CONFIG } from '../config/gymConfig';
import { fetchBillByTxnId } from '../services/sheetApi';
import { formatDisplayDate } from '../utils/dateUtils';
import { generateReceiptPdf } from '../utils/pdfGenerator';
import {
  applyTheme,
  getInitialTheme,
  getSavedTheme,
  saveThemePreference,
} from '../utils/themeUtils';

export default function BillPage() {
  const { txnId } = useParams();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
    setLoading(true);
    fetchBillByTxnId(txnId)
      .then((res) => {
        if (!active) return;
        if (res.success && res.bill) {
          setBill(res.bill);
        } else {
          setError(res.message || 'Receipt not found');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load receipt');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [txnId]);

  const themeToggleBtn = (
    <button
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="click-3d fixed top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/35 bg-white text-orange-600 shadow-sm hover:bg-orange-50 dark:bg-zinc-900 dark:text-orange-400 dark:hover:bg-zinc-800"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-4 text-sm text-slate-500 transition-colors duration-200 dark:bg-black dark:text-zinc-400">
        {themeToggleBtn}
        Loading digital receipt...
      </div>
    );
  }

  if (error || !bill) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white p-4 text-center transition-colors duration-200 dark:bg-black">
        {themeToggleBtn}
        <div className="card-3d max-w-sm rounded-3xl p-8">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-orange-500" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Receipt Not Found</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            We could not locate transaction <strong>{txnId}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const isPaid = bill.Payment_Status === 'Paid';

  return (
    <div className="min-h-screen bg-white px-4 py-8 text-slate-900 transition-colors duration-200 dark:bg-black dark:text-zinc-100">
      {themeToggleBtn}

      <div className="card-3d mx-auto max-w-lg overflow-hidden rounded-3xl">
        {/* Top Brand Banner */}
        <div className="border-b border-orange-500/30 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 px-6 py-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-950/50 ring-1 ring-orange-400/50">
                <Dumbbell className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  {GYM_CONFIG.GYM_NAME}
                </h1>
                <p className="text-xs text-zinc-400">{GYM_CONFIG.ADDRESS}</p>
                <p className="text-xs text-zinc-400">Phone: {GYM_CONFIG.PHONE}</p>
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                isPaid
                  ? 'bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40'
                  : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
              }`}
            >
              {isPaid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {bill.Payment_Status}
            </span>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 text-xs dark:border-zinc-800">
            <div>
              <span className="text-slate-500 dark:text-zinc-400">Receipt No</span>
              <p className="font-bold text-slate-900 dark:text-white">{bill.Txn_ID}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500 dark:text-zinc-400">Member ID</span>
              <p className="font-bold text-orange-600 dark:text-orange-400">{bill.Member_ID}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/80">
            <p className="text-[11px] font-bold tracking-wider text-orange-600 uppercase dark:text-orange-400">
              Billed To
            </p>
            <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">{bill.Name}</p>
            <p className="text-xs text-slate-600 dark:text-zinc-300">WhatsApp: {bill.Phone}</p>
            {bill.Email && (
              <p className="text-xs text-slate-600 dark:text-zinc-300">Email: {bill.Email}</p>
            )}
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">Membership Plan</span>
              <span className="font-bold text-slate-900 dark:text-white">{bill.Plan_Name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">Validity Period</span>
              <span className="font-medium text-slate-800 dark:text-zinc-200">
                {formatDisplayDate(bill.Join_Date)} – {formatDisplayDate(bill.Expiry_Date)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">Payment Mode</span>
              <span className="font-medium text-slate-800 dark:text-zinc-200">
                {bill.Payment_Mode}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-zinc-800">
              <span className="font-bold text-slate-900 dark:text-white">Total Amount</span>
              <span className="text-xl font-extrabold text-orange-600 dark:text-orange-400">
                ₹{Number(bill.Amount || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            onClick={() => generateReceiptPdf(bill)}
            className="click-3d flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-950/30 hover:from-orange-400 hover:to-orange-500"
          >
            <Download className="h-4 w-4" />
            Download PDF Receipt
          </button>

          <div className="border-t border-slate-200 pt-4 dark:border-zinc-800">
            <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-zinc-400">
              Terms & Conditions
            </p>
            <ul className="space-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
              {GYM_CONFIG.TERMS.map((t, i) => (
                <li key={i}>• {t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

