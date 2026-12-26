import { Users, Clock, AlertTriangle, IndianRupee, Download } from 'lucide-react';
import { getCurrentYearMonth, getDaysFromToday } from '../utils/dateUtils';
import { downloadMonthlyRevenueCsv } from '../utils/csvExport';

export default function KpiCards({ members = [] }) {
  const currentMonth = getCurrentYearMonth();

  // 1. Total Active Members (unique Member_IDs with Paid status and Expiry_Date >= today)
  const activeMemberIds = new Set();
  const expiring7DaysIds = new Set();

  members.forEach((m) => {
    if (m.Payment_Status !== 'Paid') return;
    const days = getDaysFromToday(m.Expiry_Date);
    if (days !== null && days >= 0) {
      activeMemberIds.add(m.Member_ID);
      if (days <= 7) {
        expiring7DaysIds.add(m.Member_ID);
      }
    }
  });

  // 2. Pending Fees Count
  const pendingCount = members.filter((m) => m.Payment_Status === 'Pending').length;

  // 3. This Month's Revenue + UPI/Cash/Card breakdown
  const paidThisMonth = members.filter((m) => {
    if (m.Payment_Status !== 'Paid') return false;
    const ym = String(m.Join_Date || m.Created_At || '').slice(0, 7);
    return ym === currentMonth;
  });

  const revenueTotals = paidThisMonth.reduce(
    (acc, m) => {
      const amt = Number(m.Amount || 0);
      acc.total += amt;
      const mode = String(m.Payment_Mode || 'UPI').toLowerCase();
      if (mode === 'upi') acc.upi += amt;
      else if (mode === 'cash') acc.cash += amt;
      else if (mode === 'card') acc.card += amt;
      return acc;
    },
    { total: 0, upi: 0, cash: 0, card: 0 }
  );

  const handleExportCsv = () => {
    const count = downloadMonthlyRevenueCsv(members);
    if (count === 0) {
      alert(`No Paid transactions found for ${currentMonth} to export.`);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {/* Active Members */}
      <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
            Active Members
          </span>
          <div className="rounded-xl bg-gradient-to-br from-orange-500/20 to-orange-600/10 p-2 text-orange-600 shadow-sm ring-1 ring-orange-500/30 dark:text-orange-400">
            <Users className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {activeMemberIds.size}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Unique paid members valid today</p>
      </div>

      {/* Pending Fees */}
      <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
            Pending Fees
          </span>
          <div className="rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-600/10 p-2 text-amber-600 shadow-sm ring-1 ring-amber-500/30 dark:text-amber-400">
            <Clock className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {pendingCount}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Awaiting payment approval</p>
      </div>

      {/* Expiring in 7 Days */}
      <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
            Expiring in 7 Days
          </span>
          <div className="rounded-xl bg-gradient-to-br from-rose-500/20 to-orange-600/10 p-2 text-rose-600 shadow-sm ring-1 ring-rose-500/30 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {expiring7DaysIds.size}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Due for renewal soon</p>
      </div>

      {/* This Month's Revenue + CSV Export */}
      <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
            Revenue ({currentMonth})
          </span>
          <button
            onClick={handleExportCsv}
            title="Download Monthly Revenue CSV"
            className="click-3d flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-b from-orange-500 to-orange-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm ring-1 ring-orange-400/40 hover:from-orange-400 hover:to-orange-500"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <IndianRupee className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          <p className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            {revenueTotals.total.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-300">
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 ring-1 ring-slate-200 dark:bg-zinc-900/90 dark:ring-orange-500/20">
            UPI: ₹{revenueTotals.upi.toLocaleString('en-IN')}
          </span>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 ring-1 ring-slate-200 dark:bg-zinc-900/90 dark:ring-orange-500/20">
            Cash: ₹{revenueTotals.cash.toLocaleString('en-IN')}
          </span>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 ring-1 ring-slate-200 dark:bg-zinc-900/90 dark:ring-orange-500/20">
            Card: ₹{revenueTotals.card.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </div>
  );
}

