import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Dumbbell, Download, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { GYM_CONFIG } from '../config/gymConfig';
import { fetchBillByTxnId } from '../services/sheetApi';
import { formatDisplayDate } from '../utils/dateUtils';
import { generateReceiptPdf } from '../utils/pdfGenerator';

export default function BillPage() {
  const { txnId } = useParams();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm text-slate-500">
        Loading digital receipt...
      </div>
    );
  }

  if (error || !bill) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-4 text-center">
        <div className="max-w-sm rounded-3xl bg-white p-8 shadow-lg">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <h1 className="text-lg font-bold text-slate-900">Receipt Not Found</h1>
          <p className="mt-1 text-xs text-slate-500">
            We could not locate transaction <strong>{txnId}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const isPaid = bill.Payment_Status === 'Paid';

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-lg overflow-hidden rounded-3xl bg-white shadow-xl">
        {/* Top Brand Banner */}
        <div className="bg-slate-900 px-6 py-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
                <Dumbbell className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight">{GYM_CONFIG.GYM_NAME}</h1>
                <p className="text-xs text-slate-400">{GYM_CONFIG.ADDRESS}</p>
                <p className="text-xs text-slate-400">Phone: {GYM_CONFIG.PHONE}</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                isPaid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {isPaid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {bill.Payment_Status}
            </span>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-xs">
            <div>
              <span className="text-slate-400">Receipt No</span>
              <p className="font-bold text-slate-900">{bill.Txn_ID}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-400">Member ID</span>
              <p className="font-bold text-slate-900">{bill.Member_ID}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Billed To
            </p>
            <p className="mt-1 text-base font-bold text-slate-900">{bill.Name}</p>
            <p className="text-xs text-slate-600">WhatsApp: {bill.Phone}</p>
            {bill.Email && <p className="text-xs text-slate-600">Email: {bill.Email}</p>}
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Membership Plan</span>
              <span className="font-bold text-slate-900">{bill.Plan_Name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Validity Period</span>
              <span className="font-medium text-slate-800">
                {formatDisplayDate(bill.Join_Date)} – {formatDisplayDate(bill.Expiry_Date)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Mode</span>
              <span className="font-medium text-slate-800">{bill.Payment_Mode}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="font-bold text-slate-900">Total Amount</span>
              <span className="text-xl font-extrabold text-emerald-600">
                ₹{Number(bill.Amount || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            onClick={() => generateReceiptPdf(bill)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Download PDF Receipt
          </button>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Terms & Conditions
            </p>
            <ul className="space-y-1 text-[11px] text-slate-500">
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

