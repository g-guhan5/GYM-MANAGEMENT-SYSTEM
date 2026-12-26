import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Dumbbell,
  QrCode,
  UserPlus,
  LogOut,
  Search,
  RefreshCw,
  CheckCircle,
  MessageCircle,
  FileText,
  RotateCw,
  Sun,
  Moon,
} from 'lucide-react';
import { DEFAULT_PLANS, GYM_CONFIG, WHATSAPP_TEMPLATES } from '../config/gymConfig';
import {
  addOrRenewMember,
  fetchAllData,
  isDemoMode,
  markTransactionPaid,
} from '../services/sheetApi';
import { formatDisplayDate, getDaysFromToday } from '../utils/dateUtils';
import { buildPaidReceiptWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsappUtils';
import {
  applyTheme,
  getInitialTheme,
  getSavedTheme,
  saveThemePreference,
} from '../utils/themeUtils';
import KpiCards from '../components/KpiCards';
import DeskQrModal from '../components/DeskQrModal';
import MemberFormModal from '../components/MemberFormModal';

const EXPIRY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'today', label: 'Expiring Today' },
  { id: 'next3', label: 'Next 3 Days' },
  { id: 'next7', label: 'Next 7 Days' },
  { id: 'expired', label: 'Expired' },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [selectedTemplate, setSelectedTemplate] = useState('friendly');

  const [showQrModal, setShowQrModal] = useState(false);
  const [memberModal, setMemberModal] = useState(null); // { mode: 'add'|'renew', initialMember }
  const [pendingModes, setPendingModes] = useState({}); // { [txnId]: 'UPI'|'Cash'|'Card' }
  const [processingTxn, setProcessingTxn] = useState('');
  const [paidConfirmation, setPaidConfirmation] = useState(null); // { member, waUrl, receiptUrl }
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

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAllData();
      if (res.members) {
        // Show newest first
        setMembers([...res.members].reverse());
      }
      if (res.plans && res.plans.length > 0) {
        setPlans(res.plans);
      }
    } catch (err) {
      setError(err.message || 'Failed to load data from Google Sheets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('saro_owner_auth');
    navigate('/login', { replace: true });
  };

  const handleSaveMember = async (payload, action) => {
    const res = await addOrRenewMember(payload, action);
    if (!res.success) throw new Error(res.message || 'Save failed');
    await loadData();
  };

  const handleMarkPaid = async (member) => {
    const mode = pendingModes[member.Txn_ID] || member.Payment_Mode || 'UPI';
    const receiptUrl = `${window.location.origin}/bill/${member.Txn_ID}`;
    setProcessingTxn(member.Txn_ID);
    try {
      const res = await markTransactionPaid({
        txnId: member.Txn_ID,
        paymentMode: mode,
        receiptUrl,
      });
      if (!res.success) throw new Error(res.message || 'Update failed');

      const updatedMember = res.data || {
        ...member,
        Payment_Status: 'Paid',
        Payment_Mode: mode,
        Receipt_URL: receiptUrl,
      };
      const waUrl = buildWhatsAppUrl(
        updatedMember.Phone,
        buildPaidReceiptWhatsAppMessage(updatedMember, receiptUrl)
      );
      setPaidConfirmation({ member: updatedMember, waUrl, receiptUrl });
      await loadData();
    } catch (err) {
      alert(err.message || 'Could not mark as paid');
    } finally {
      setProcessingTxn('');
    }
  };

  // Compute tab counts & filtered list
  const tabCounts = useMemo(() => {
    const counts = { all: members.length, pending: 0, today: 0, next3: 0, next7: 0, expired: 0 };
    members.forEach((m) => {
      if (m.Payment_Status === 'Pending') counts.pending += 1;
      const days = getDaysFromToday(m.Expiry_Date);
      if (days === null) return;
      if (m.Payment_Status === 'Paid') {
        if (days === 0) counts.today += 1;
        if (days >= 0 && days <= 3) counts.next3 += 1;
        if (days >= 0 && days <= 7) counts.next7 += 1;
        if (days < 0) counts.expired += 1;
      }
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (q) {
        const hay = `${m.Name} ${m.Phone} ${m.Member_ID} ${m.Txn_ID}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (activeTab === 'all') return true;
      if (activeTab === 'pending') return m.Payment_Status === 'Pending';

      const days = getDaysFromToday(m.Expiry_Date);
      if (days === null || m.Payment_Status !== 'Paid') return false;
      if (activeTab === 'today') return days === 0;
      if (activeTab === 'next3') return days >= 0 && days <= 3;
      if (activeTab === 'next7') return days >= 0 && days <= 7;
      if (activeTab === 'expired') return days < 0;
      return true;
    });
  }, [members, search, activeTab]);

  const templateObj = WHATSAPP_TEMPLATES[selectedTemplate] || WHATSAPP_TEMPLATES.friendly;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-white pb-12 text-slate-900 transition-colors duration-200 dark:bg-black dark:text-zinc-100">
      {/* Top Header: Left = Horizontal Logo + Gym Name | Right = Add Member (icon), Scan QR, Theme Switch, Logout */}
      <header className="header-3d sticky top-0 z-30 text-slate-900 dark:text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-950/30 ring-1 ring-orange-400/50 sm:h-10 sm:w-10">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base lg:text-lg dark:text-white">
                {GYM_CONFIG.GYM_NAME}
              </h1>
              {isDemoMode() && (
                <span className="hidden shrink-0 rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-700 ring-1 ring-orange-500/30 sm:inline-flex dark:bg-orange-500/20 dark:text-orange-300">
                  DEMO
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setMemberModal({ mode: 'add', initialMember: null })}
              aria-label="Add Member"
              title="Add Member"
              className="click-3d flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-md shadow-orange-950/30 ring-1 ring-orange-400/50 hover:from-orange-400 hover:to-orange-500 sm:h-10 sm:w-10"
            >
              <UserPlus className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              onClick={() => setShowQrModal(true)}
              aria-label="Scan QR Code"
              title="Scan QR Code"
              className="click-3d flex h-9 items-center gap-1.5 rounded-xl bg-white/90 px-2.5 text-xs font-semibold text-orange-600 ring-1 ring-orange-500/35 hover:bg-orange-50 sm:h-10 sm:px-3 dark:bg-zinc-900/90 dark:text-orange-400 dark:hover:bg-zinc-800"
            >
              <QrCode className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden text-slate-800 md:inline dark:text-zinc-200">Scan QR</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="click-3d flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-orange-600 ring-1 ring-orange-500/35 hover:bg-orange-50 sm:h-10 sm:w-10 dark:bg-zinc-900/90 dark:text-orange-400 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>

            <button
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
              className="click-3d flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-orange-600 ring-1 ring-orange-500/35 hover:bg-rose-50 hover:text-rose-600 sm:h-10 sm:w-10 dark:bg-zinc-900/90 dark:text-orange-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-3.5 pt-5 sm:space-y-6 sm:px-6 sm:pt-6 lg:px-8">
        {error && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50/95 p-4 text-sm text-rose-700 shadow-sm backdrop-blur-md dark:border-rose-500/40 dark:bg-rose-950/80 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* Paid Confirmation Banner with WhatsApp Receipt Trigger */}
        {paidConfirmation && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-300 bg-white/95 p-4 text-sm text-slate-900 shadow-lg backdrop-blur-md dark:border-orange-500/40 dark:bg-zinc-900/90 dark:text-zinc-100">
            <div>
              <strong className="text-orange-600 dark:text-orange-400">Payment Approved!</strong>{' '}
              {paidConfirmation.member.Name} ({paidConfirmation.member.Txn_ID}) marked as Paid.
            </div>
            <div className="flex items-center gap-2">
              <a
                href={paidConfirmation.waUrl}
                target="_blank"
                rel="noreferrer"
                className="click-3d flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:from-orange-400 hover:to-orange-500"
              >
                <MessageCircle className="h-4 w-4" />
                Send WhatsApp Bill
              </a>
              <button
                onClick={() => setPaidConfirmation(null)}
                className="click-3d rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* 4 KPI Summary Cards */}
        <KpiCards members={members} />

        {/* Search + Filter + WhatsApp Template Controls */}
        <section className="card-3d rounded-2xl p-3.5 sm:p-4 lg:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-orange-500 dark:text-orange-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Name, Phone, Member ID, or Txn ID..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-zinc-700/80 dark:bg-zinc-950/90 dark:text-white dark:placeholder-zinc-500 dark:focus:bg-zinc-950"
              />
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-start">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  WhatsApp Tone:
                </span>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none dark:border-zinc-700/80 dark:bg-zinc-950/90 dark:text-zinc-200"
                >
                  {Object.values(WHATSAPP_TEMPLATES).map((t) => (
                    <option
                      key={t.id}
                      value={t.id}
                      className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white"
                    >
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={loadData}
                title="Refresh from Google Sheets"
                aria-label="Refresh data"
                className="click-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-orange-600 hover:border-orange-500/50 hover:bg-orange-50 dark:border-zinc-700/80 dark:bg-zinc-950/90 dark:text-orange-400 dark:hover:bg-zinc-900"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Expiry Filter Tabs */}
          <div className="mt-3.5 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
            {EXPIRY_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`click-3d flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/80 dark:bg-zinc-900/90 dark:text-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? 'bg-black/30 text-white'
                        : 'bg-white text-orange-600 dark:bg-zinc-950 dark:text-orange-400'
                    }`}
                  >
                    {tabCounts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Member Transactions List */}
        <section className="space-y-3">
          {loading ? (
            <div className="card-3d rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-zinc-400">
              Loading member records...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="card-3d rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-zinc-400">
              No matching transactions found.
            </div>
          ) : (
            filteredMembers.map((m) => {
              const daysLeft = getDaysFromToday(m.Expiry_Date);
              const isPending = m.Payment_Status === 'Pending';
              const isExpired = !isPending && daysLeft !== null && daysLeft < 0;
              const waUrl = buildWhatsAppUrl(m.Phone, templateObj.buildMessage(m));

              return (
                <div
                  key={m.Txn_ID}
                  className="card-3d card-3d-hover flex flex-col justify-between gap-3.5 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {m.Name}
                      </span>
                      <span className="rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-zinc-900 dark:text-orange-300 dark:ring-orange-500/25">
                        {m.Member_ID}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-500">{m.Txn_ID}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isPending
                            ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40'
                            : isExpired
                              ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40'
                              : 'bg-orange-100 text-orange-800 ring-1 ring-orange-300 dark:bg-orange-500/20 dark:text-orange-300 dark:ring-orange-500/40'
                        }`}
                      >
                        {isPending
                          ? 'Pending'
                          : isExpired
                            ? `Expired (${Math.abs(daysLeft)}d ago)`
                            : daysLeft === 0
                              ? 'Expires Today'
                              : `Active (${daysLeft}d left)`}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-zinc-300">
                      <span>📞 {m.Phone}</span>
                      <span>
                        🏋️ {m.Plan_Name} —{' '}
                        <strong className="text-orange-600 dark:text-orange-400">
                          ₹{Number(m.Amount).toLocaleString('en-IN')}
                        </strong>
                      </span>
                      <span>
                        📅 {formatDisplayDate(m.Join_Date)} → {formatDisplayDate(m.Expiry_Date)}
                      </span>
                      <span>💳 {m.Payment_Mode}</span>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    {isPending ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 p-1 dark:border-amber-500/35 dark:bg-amber-950/40">
                        <select
                          value={pendingModes[m.Txn_ID] || m.Payment_Mode || 'UPI'}
                          onChange={(e) =>
                            setPendingModes((prev) => ({ ...prev, [m.Txn_ID]: e.target.value }))
                          }
                          className="rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none dark:bg-zinc-900 dark:text-zinc-200"
                        >
                          <option value="UPI" className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white">
                            UPI
                          </option>
                          <option value="Cash" className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white">
                            Cash
                          </option>
                          <option value="Card" className="bg-white text-slate-900 dark:bg-zinc-900 dark:text-white">
                            Card
                          </option>
                        </select>
                        <button
                          onClick={() => handleMarkPaid(m)}
                          disabled={processingTxn === m.Txn_ID}
                          className="click-3d flex items-center gap-1 rounded-lg bg-gradient-to-b from-orange-500 to-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:from-orange-400 hover:to-orange-500 disabled:opacity-60"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          {processingTxn === m.Txn_ID ? 'Updating...' : 'Mark as Paid'}
                        </button>
                      </div>
                    ) : (
                      <Link
                        to={`/bill/${m.Txn_ID}`}
                        className="click-3d flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-orange-500/50 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <FileText className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                        Bill
                      </Link>
                    )}

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="click-3d flex items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    <button
                      onClick={() => setMemberModal({ mode: 'renew', initialMember: m })}
                      className="click-3d flex items-center gap-1 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:from-orange-400 hover:to-orange-500"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Renew
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </main>

      {showQrModal && <DeskQrModal onClose={() => setShowQrModal(false)} />}

      {memberModal && (
        <MemberFormModal
          mode={memberModal.mode}
          initialMember={memberModal.initialMember}
          plans={plans}
          existingMembers={members}
          onClose={() => setMemberModal(null)}
          onSave={handleSaveMember}
        />
      )}
    </div>
  );
}

