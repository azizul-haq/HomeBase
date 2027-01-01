import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope, getBuildingBadgeStyle } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { formatMoney, formatEntityId } from '@/lib/utils';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Building2,
  RefreshCw,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  UserPlus,
  CreditCard,
  Receipt,
  Home,
  Wallet,
  Clock,
  TrendingUp,
  Gauge,
  Wrench,
  ShieldCheck,
  FileText,
  AlertCircle,
  Calendar,
  Phone,
  MessageCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

const BN_MONTHS_SHORT = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
const BN_MONTHS_LONG = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function formatMonthShort(ym, isBn) {
  if (!ym || typeof ym !== 'string') return ym || '';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  if (isBn) return BN_MONTHS_SHORT[m - 1] || ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

function formatMonthLong(ym, isBn) {
  if (!ym || typeof ym !== 'string') {
    const now = new Date();
    return isBn
      ? `${BN_MONTHS_LONG[now.getMonth()]} ${now.getFullYear()}`
      : now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  if (isBn) return `${BN_MONTHS_LONG[m - 1]} ${y}`;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getGreeting(isBn) {
  const hour = new Date().getHours();
  if (isBn) {
    if (hour < 5) return 'স্বাগতম';
    if (hour < 12) return 'সুপ্রভাত';
    if (hour < 17) return 'শুভ অপরাহ্ণ';
    return 'শুভ সন্ধ্যা';
  }
  if (hour < 5) return 'Welcome back';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatCompactMoney(val) {
  const num = Number(val) || 0;
  if (num === 0) return '৳0';
  if (Math.abs(num) >= 10000000) return `৳${(num / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (Math.abs(num) >= 100000) return `৳${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (Math.abs(num) >= 1000) return `৳${(num / 1000).toFixed(0)}k`;
  return `৳${num}`;
}

function formatLoadedTime(date) {
  if (!date) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function buildWhatsAppUrl(phone, inv, isBn) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  let normalized = digits;
  if (digits.startsWith('01') && digits.length === 11) {
    normalized = `88${digits}`;
  } else if (digits.startsWith('1') && digits.length === 10) {
    normalized = `880${digits}`;
  }
  const amountStr = formatMoney(inv.due_amount);
  const text = isBn
    ? `আসসালামু আলাইকুম ${inv.tenant_name}, ফ্ল্যাট ${inv.unit_no} (${inv.building_name})-এর বিল (${inv.invoice_no}) বাবদ ${amountStr} বকেয়া রয়েছে। অনুগ্রহ করে সুবিধামতো পরিশোধ করবেন। ধন্যবাদ।`
    : `Assalamu Alaikum ${inv.tenant_name}, this is a gentle reminder that ${amountStr} is currently due for Flat ${inv.unit_no} (${inv.building_name}, Bill ${inv.invoice_no}). Please let us know once paid. Thank you.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function CollectionTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-lg px-3.5 py-2.5 text-[13px]">
      <div className="font-bold text-[#0F172A] mb-1.5">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-5 py-0.5">
          <span className="flex items-center gap-2 text-[#475569]">
            <span
              className="h-2.5 w-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-[#0F172A] tabular-nums">
            {formatMoney(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

const AVATAR_TONES = [
  'bg-teal-50 text-teal-700 border border-teal-200/70',
  'bg-blue-50 text-blue-700 border border-blue-200/70',
  'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
  'bg-amber-50 text-amber-800 border border-amber-200/70',
  'bg-violet-50 text-violet-700 border border-violet-200/70',
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash', labelBn: 'নগদ (Cash)' },
  { value: 'BKASH', label: 'bKash', labelBn: 'বিকাশ' },
  { value: 'NAGAD', label: 'Nagad', labelBn: 'নগদ' },
  { value: 'BANK', label: 'Bank', labelBn: 'ব্যাংক' },
];

export default function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId, activeBuilding } = useBuildingScope();
  const { isBn } = useWorkspaceLang();

  const isOwner = user?.role === 'OWNER';
  const canViewReports = isOwner || hasPermission('report.view');
  const canCollectPayment = isOwner || hasPermission('payment.collect');
  const canViewDues = canViewReports || hasPermission('invoice.manage');
  const canViewAgreements =
    canViewReports || hasPermission('agreement.manage') || hasPermission('invoice.manage');
  const canViewMaintenance = isOwner || hasPermission('maintenance.manage');
  const canViewBuildings = isOwner || hasPermission('building.manage') || canViewReports;
  const canViewTenants =
    isOwner ||
    hasPermission('tenant.manage') ||
    hasPermission('agreement.manage') ||
    hasPermission('payment.collect');

  const [overview, setOverview] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedAt, setLoadedAt] = useState(() => new Date());

  // Quick Collect Payment Modal state
  const [collectInvoice, setCollectInvoice] = useState(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState('CASH');
  const [collectRef, setCollectRef] = useState('');
  const [collectNote, setCollectNote] = useState('');
  const [collecting, setCollecting] = useState(false);

  const fetchOverview = useCallback(
    async (isRefresh = false) => {
      if (!canViewReports) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const params = {};
        if (selectedMonth) params.month = selectedMonth;
        if (selectedBuildingId && selectedBuildingId !== 'ALL') {
          params.building_id = selectedBuildingId;
        }

        const res = await api.get('/dashboard/overview', { params });
        const data = res.data || null;
        setOverview(data);
        if (!selectedMonth && data?.selected_month) {
          setSelectedMonth(data.selected_month);
        }
        setLoadedAt(new Date());
      } catch (err) {
        console.error('Failed to fetch dashboard overview:', err);
        toast.error(
          isBn ? 'ড্যাশবোর্ড ডেটা লোড করা যায়নি।' : 'Could not load dashboard overview.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [canViewReports, selectedMonth, selectedBuildingId, isBn]
  );

  useEffect(() => {
    fetchOverview(false);
  }, [fetchOverview]);

  const openCollectModal = (inv) => {
    setCollectInvoice(inv);
    setCollectAmount(String(inv.due_amount || ''));
    setCollectMethod('CASH');
    setCollectRef('');
    setCollectNote('');
  };

  const handleQuickCollect = async (e) => {
    e.preventDefault();
    if (!collectInvoice) return;
    const numericAmount = Number(collectAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error(isBn ? 'সঠিক টাকার পরিমাণ লিখুন।' : 'Please enter a valid payment amount.');
      return;
    }
    if (numericAmount > Number(collectInvoice.due_amount) + 0.01) {
      toast.error(
        isBn
          ? 'বকেয়ার চেয়ে বেশি টাকা নেওয়া যাবে না।'
          : 'Amount cannot exceed the remaining due balance.'
      );
      return;
    }

    try {
      setCollecting(true);
      await api.post('/payments', {
        invoice_id: Number(collectInvoice.id),
        amount: numericAmount,
        method: collectMethod,
        reference_no: collectRef.trim() || undefined,
        note: collectNote.trim() || undefined,
      });
      toast.success(
        isBn
          ? `ফ্ল্যাট ${collectInvoice.unit_no} থেকে ${formatMoney(numericAmount)} আদায় হয়েছে।`
          : `Collected ${formatMoney(numericAmount)} from Flat ${collectInvoice.unit_no}.`
      );
      setCollectInvoice(null);
      fetchOverview(true);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        (isBn ? 'পেমেন্ট সেভ করা যায়নি।' : 'Failed to record payment.');
      toast.error(msg);
    } finally {
      setCollecting(false);
    }
  };

  const portfolio = overview?.portfolio || {};
  const financials = overview?.financials || {};
  const attention = overview?.attention || {};
  const aging = overview?.aging || {};
  const topUnpaid = overview?.top_unpaid || [];
  const buildings = overview?.buildings || [];
  const recentTenants = overview?.recent_tenants || [];
  const availableMonths = overview?.available_months || [];
  const activeMonthYm = selectedMonth || overview?.selected_month || '';

  const totalBuildings = Number(portfolio.total_buildings || 0);
  const totalUnits = Number(portfolio.total_units || 0);
  const occupiedUnits = Number(portfolio.occupied_units || 0);
  const vacantUnits = Number(portfolio.vacant_units || 0);
  const maintenanceUnits = Number(portfolio.maintenance_units || 0);
  const occupancyRate = Number(portfolio.occupancy_rate || 0);
  const activeTenants = Number(portfolio.active_tenants || 0);

  const monthBilled = Number(financials.month_billed || 0);
  const monthCollected = Number(financials.month_collected || 0);
  const prevMonthCollected = Number(financials.prev_month_collected || 0);
  const collectionRate = Number(financials.collection_rate || 0);
  const totalDues = Number(financials.total_outstanding_dues || 0);
  const unpaidCount = Number(financials.unpaid_invoices_count || 0);
  const monthExpenses = Number(financials.month_expenses || 0);
  const noi = Number(financials.net_operating_income || 0);

  const revenueTrendData = useMemo(
    () =>
      (overview?.revenue_trend || []).map((item) => ({
        label: formatMonthShort(item.month, isBn),
        collected: Number(item.collected || 0),
        unpaid: Number(item.unpaid || 0),
        billed: Number(item.billed || 0),
      })),
    [overview, isBn]
  );

  const hasChartData = revenueTrendData.some((d) => d.collected > 0 || d.unpaid > 0);
  const chartTotalCollected = revenueTrendData.reduce((s, d) => s + d.collected, 0);
  const chartRangeLabel = useMemo(() => {
    const trend = overview?.revenue_trend || [];
    if (trend.length < 2) return '';
    const first = trend[0]?.month;
    const last = trend[trend.length - 1]?.month;
    if (!first || !last) return '';
    const lastYear = last.split('-')[0] || '';
    return `${formatMonthShort(first, isBn)} – ${formatMonthShort(last, isBn)} ${lastYear}`;
  }, [overview, isBn]);

  const notDueAmount = Number(aging.bucket_not_due || 0);
  const agingBuckets = [
    ...(notDueAmount > 0
      ? [
          {
            label: isBn ? 'সময় বাকি' : 'Not due yet',
            amount: notDueAmount,
            barColor: 'bg-[#64748B]',
          },
        ]
      : []),
    { label: isBn ? '১–৩০ দিন' : '1–30 days', amount: Number(aging.bucket_1_30 || 0), barColor: 'bg-[#F59E0B]' },
    { label: isBn ? '৩১–৬০ দিন' : '31–60 days', amount: Number(aging.bucket_31_60 || 0), barColor: 'bg-[#F59E0B]' },
    { label: isBn ? '৬১–৯০ দিন' : '61–90 days', amount: Number(aging.bucket_61_90 || 0), barColor: 'bg-[#EF4444]' },
    { label: isBn ? '৯০+ দিন' : '90+ days', amount: Number(aging.bucket_90_plus || 0), barColor: 'bg-[#EF4444]' },
  ];
  const agingTotal = Number(aging.total || 0);

  const attentionItems = [
    canViewDues && {
      key: 'dues',
      count: Number(attention.unpaid_invoices || 0),
      label: isBn ? 'বকেয়া ভাড়া ও ইউটিলিটি বিল' : 'Unpaid rent & utility bills',
      to: '/billing/dues',
      icon: Clock,
      iconTone:
        Number(attention.unpaid_invoices || 0) > 0
          ? 'bg-amber-50 text-amber-600'
          : 'bg-slate-100 text-slate-400',
      pill:
        Number(attention.unpaid_invoices || 0) > 0
          ? 'bg-amber-100 text-amber-800'
          : 'bg-slate-100 text-slate-500',
    },
    canViewMaintenance && {
      key: 'mnt',
      count: Number(attention.open_repairs || 0),
      label: isBn ? 'চলমান মেরামতের কাজ' : 'Open repair requests',
      to: '/operations/maintenance',
      icon: Wrench,
      iconTone:
        Number(attention.open_repairs || 0) > 0
          ? 'bg-rose-50 text-rose-600'
          : 'bg-slate-100 text-slate-400',
      pill:
        Number(attention.open_repairs || 0) > 0
          ? 'bg-rose-100 text-rose-700'
          : 'bg-slate-100 text-slate-500',
    },
    canViewAgreements && {
      key: 'exp',
      count: Number(attention.expiring_agreements || 0),
      label: isBn ? '৬০ দিনে মেয়াদ শেষ চুক্তি' : 'Leases ending in 60 days',
      to: '/agreements',
      icon: FileText,
      iconTone:
        Number(attention.expiring_agreements || 0) > 0
          ? 'bg-blue-50 text-blue-600'
          : 'bg-slate-100 text-slate-400',
      pill:
        Number(attention.expiring_agreements || 0) > 0
          ? 'bg-blue-100 text-blue-700'
          : 'bg-slate-100 text-slate-500',
    },
    canViewTenants && {
      key: 'kyc',
      count: Number(attention.pending_nid || 0),
      label: isBn ? 'যাচাই বাকি ভাড়াটিয়া NID' : 'Pending tenant NID checks',
      to: '/tenants?nid_verified=false',
      icon: ShieldCheck,
      iconTone:
        Number(attention.pending_nid || 0) > 0
          ? 'bg-teal-50 text-teal-600'
          : 'bg-slate-100 text-slate-400',
      pill:
        Number(attention.pending_nid || 0) > 0
          ? 'bg-teal-100 text-teal-800'
          : 'bg-slate-100 text-slate-500',
    },
  ].filter(Boolean);

  const quickTasks = [
    {
      label: isBn ? 'মাসিক বিল' : 'Monthly Bills',
      to: '/billing/invoices',
      icon: Receipt,
      perm: 'invoice.manage',
    },
    {
      label: isBn ? 'বকেয়া তালিকা' : 'Due List',
      to: '/billing/dues',
      icon: Clock,
      perm: 'invoice.manage',
    },
    {
      label: isBn ? 'মিটার এন্ট্রি' : 'Meter Entry',
      to: '/billing/meter-readings',
      icon: Gauge,
      perm: 'meter.enter',
    },
    {
      label: isBn ? 'নতুন মুভ-ইন' : 'New Move-In',
      to: '/move-in',
      icon: UserPlus,
      perm: 'agreement.manage',
    },
    {
      label: isBn ? 'খরচ যোগ' : 'Add Expense',
      to: '/expenses',
      icon: Wallet,
      perm: 'expense.manage',
    },
    {
      label: isBn ? 'মেরামত' : 'Repairs',
      to: '/operations/maintenance',
      icon: Wrench,
      perm: 'maintenance.manage',
    },
  ].filter((a) => isOwner || hasPermission(a.perm));

  const firstName = String(user?.name || (isBn ? 'বাড়িওয়ালা' : 'Owner')).trim();
  const openRepairsCount = Number(attention.open_repairs || 0);
  const statusSummaryParts = [];
  if (unpaidCount > 0) {
    statusSummaryParts.push(
      isBn
        ? `${unpaidCount}টি বকেয়া বিল`
        : `${unpaidCount} unpaid ${unpaidCount === 1 ? 'bill' : 'bills'}`
    );
  }
  if (vacantUnits > 0) {
    statusSummaryParts.push(
      isBn
        ? `${vacantUnits}টি খালি ফ্ল্যাট`
        : `${vacantUnits} vacant ${vacantUnits === 1 ? 'flat' : 'flats'}`
    );
  }
  if (openRepairsCount > 0) {
    statusSummaryParts.push(
      isBn
        ? `${openRepairsCount}টি মেরামত বাকি`
        : `${openRepairsCount} open ${openRepairsCount === 1 ? 'repair' : 'repairs'}`
    );
  }

  return (
    <div className="space-y-5">
      {/* Welcome & Month Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[24px] font-bold font-display text-[#0F172A] tracking-[-0.02em] leading-snug">
            {getGreeting(isBn)}, {firstName}
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[13px] text-[#475569]">
            {!loading && statusSummaryParts.length > 0 ? (
              <span className="font-medium text-[#334155]">
                {statusSummaryParts.join(' · ')}
              </span>
            ) : !loading && canViewReports ? (
              <span className="font-medium text-emerald-700">
                {isBn ? 'সব বিল ও ফ্ল্যাট হালনাগাদ আছে' : 'All bills and flats are up to date'}
              </span>
            ) : null}
            {!loading && <span className="text-[#CBD5E1]">•</span>}
            <span className="text-[12.5px] text-[#64748B] tabular-nums">
              {isBn ? 'আপডেট' : 'Updated'} {formatLoadedTime(loadedAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Selector */}
          {canViewReports && availableMonths.length > 0 && (
            <div className="relative flex items-center">
              <Calendar className="h-4 w-4 text-[#64748B] absolute left-3 pointer-events-none" />
              <select
                aria-label={isBn ? 'মাস নির্বাচন করুন' : 'Select month'}
                value={activeMonthYm}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="appearance-none h-10 pl-9 pr-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[13.5px] font-semibold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] cursor-pointer"
              >
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLong(ym, isBn)}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-[#64748B] absolute right-3 pointer-events-none" />
            </div>
          )}

          <button
            type="button"
            onClick={() => fetchOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[13.5px] font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 text-[#64748B] ${refreshing ? 'animate-spin' : ''}`} />
            {isBn ? 'রিফ্রেশ' : 'Refresh'}
          </button>

          {canCollectPayment && (
            <Link
              to="/billing/payments"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold shadow-sm whitespace-nowrap transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              {isBn ? 'ভাড়া আদায়' : 'Collect Rent'}
            </Link>
          )}
        </div>
      </div>

      {/* Getting Started Checklist (for brand-new owners with 0 buildings) */}
      {!loading && canViewReports && totalBuildings === 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
              {isBn ? 'আপনার প্রথম ভবন সেটআপ করুন' : 'Set up your first building'}
            </h3>
            <p className="text-[13.5px] text-[#64748B] mt-0.5">
              {isBn
                ? 'এই ৪টি ধাপ সম্পন্ন করলে ফ্ল্যাট, ভাড়াটিয়া, মিটার রিডিং ও মাসিক ভাড়া সহজেই ট্র্যাক করতে পারবেন।'
                : 'Complete these four steps to start tracking flats, tenants, meter readings, and monthly rent.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                step: '1',
                title: isBn ? 'ভবন যোগ করুন' : 'Add a building',
                desc: isBn ? 'নাম, ঠিকানা ও তলার সংখ্যা' : 'Name, address, and floor count',
                to: '/buildings',
              },
              {
                step: '2',
                title: isBn ? 'ফ্ল্যাট তৈরি করুন' : 'Add flats',
                desc: isBn ? 'ফ্ল্যাট নম্বর ও মাসিক ভাড়া' : 'Create flat numbers and monthly rent',
                to: '/units',
              },
              {
                step: '3',
                title: isBn ? 'ভাড়াটিয়া যোগ করুন' : 'Add tenants',
                desc: isBn ? 'মোবাইল নম্বর ও NID তথ্য' : 'Save phone number and NID details',
                to: '/tenants',
              },
              {
                step: '4',
                title: isBn ? 'মুভ-ইন শুরু করুন' : 'Start move-in',
                desc: isBn ? 'চুক্তি করে মাসিক বিল পাঠান' : 'Create lease and send monthly bills',
                to: '/move-in',
              },
            ].map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="group rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#0F766E]/40 hover:shadow-sm p-4 transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#123B36] text-white text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.step}
                  </span>
                  <div>
                    <div className="text-[14px] font-bold text-[#0F172A]">{item.title}</div>
                    <div className="text-[12.5px] text-[#64748B] mt-0.5">{item.desc}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0F766E] group-hover:translate-x-0.5 transition-transform self-end">
                  {isBn ? 'খুলুন' : 'Open'} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4 Main Summary KPI Cards */}
      {canViewReports && (
        loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[156px] rounded-2xl" />
            ))}
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 1. Occupied Flats */}
            <Link
              to="/units"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-[#64748B]">
                    {isBn ? 'ভাড়া দেওয়া ফ্ল্যাট' : 'Occupied Flats'}
                  </p>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none">
                      {occupiedUnits}
                    </span>
                    <span className="text-[16px] font-semibold text-[#94A3B8] tabular-nums">
                      / {totalUnits}
                    </span>
                  </div>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-100 text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white group-hover:border-[#0F766E] flex items-center justify-center shrink-0 transition-colors duration-150">
                  <Home className="h-5 w-5" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, occupancyRate))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-[#64748B] tabular-nums">
                    {vacantUnits} {isBn ? 'খালি' : 'vacant'}
                    {maintenanceUnits > 0
                      ? ` · ${maintenanceUnits} ${isBn ? 'মেরামত' : 'repair'}`
                      : ''}
                  </span>
                  <span className="font-bold text-[#0F766E] tabular-nums">
                    {occupancyRate}% {isBn ? 'পূর্ণ' : 'full'}
                  </span>
                </div>
              </div>
            </Link>

            {/* 2. Rent Collected (Selected Month + Previous Month Comparison) */}
            <Link
              to="/billing/payments"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#64748B]">
                    {isBn ? 'ভাড়া আদায়' : 'Rent Collected'}
                  </p>
                  <div className="mt-2 text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none truncate">
                    {formatMoney(monthCollected)}
                  </div>
                </div>
                <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 flex items-center justify-center shrink-0 transition-colors duration-150">
                  <Wallet className="h-5 w-5" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[12.5px] gap-2">
                  <span className="text-[#64748B] tabular-nums truncate">
                    {monthCollected === 0 && prevMonthCollected > 0
                      ? isBn
                        ? `গত মাস: ${formatMoney(prevMonthCollected)}`
                        : `Last month: ${formatMoney(prevMonthCollected)}`
                      : monthBilled > 0
                        ? isBn
                          ? `বিল ${formatMoney(monthBilled)}`
                          : `of ${formatMoney(monthBilled)} billed`
                        : isBn
                          ? `গত মাস: ${formatMoney(prevMonthCollected)}`
                          : `Last month: ${formatMoney(prevMonthCollected)}`}
                  </span>
                  <span className="font-bold text-emerald-700 tabular-nums shrink-0">
                    {monthBilled > 0 ? `${collectionRate}%` : formatMonthShort(overview?.prev_month, isBn)}
                  </span>
                </div>
              </div>
            </Link>

            {/* 3. Total Unpaid Dues */}
            <Link
              to="/billing/dues"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-amber-300 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#64748B]">
                    {isBn ? 'মোট বকেয়া' : 'Total Unpaid Dues'}
                  </p>
                  <div
                    className={`mt-2 text-[28px] font-extrabold font-display tabular-nums tracking-[-0.025em] leading-none truncate ${
                      totalDues > 0 ? 'text-[#D97706]' : 'text-[#0F172A]'
                    }`}
                  >
                    {formatMoney(totalDues)}
                  </div>
                </div>
                <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-500 flex items-center justify-center shrink-0 transition-colors duration-150">
                  <AlertCircle className="h-5 w-5" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12.5px]">
                <span className="text-[#64748B] tabular-nums">
                  {unpaidCount} {isBn ? 'টি বকেয়া বিল' : unpaidCount === 1 ? 'unpaid bill' : 'unpaid bills'}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#D97706] group-hover:translate-x-0.5 transition-transform">
                  {isBn ? 'বকেয়া তালিকা' : 'View due list'} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            {/* 4. Net Income (Selected Month) */}
            <Link
              to="/reports"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#64748B]">
                    {isBn ? 'মাসিক নিট আয়' : 'Net Income (Month)'}
                  </p>
                  <div className="mt-2 text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none truncate">
                    {formatMoney(noi)}
                  </div>
                </div>
                <div className="h-11 w-11 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] group-hover:bg-[#0F766E] group-hover:text-white group-hover:border-[#0F766E] flex items-center justify-center shrink-0 transition-colors duration-150">
                  <TrendingUp className="h-5 w-5" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12.5px]">
                <span className="text-[#64748B] tabular-nums">
                  {isBn ? 'খরচ' : 'Expenses'}: {formatMoney(monthExpenses)}
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] group-hover:translate-x-0.5 transition-transform">
                  {isBn ? 'রিপোর্ট' : 'Reports'} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </section>
        )
      )}

      {/* Slim Executive Quick Actions Bar with Hover Icon-Fill */}
      {quickTasks.length > 0 && (
        <section className="flex flex-wrap items-center gap-2">
          {quickTasks.map((task) => {
            const Icon = task.icon;
            return (
              <Link
                key={task.to}
                to={task.to}
                className="group bg-white rounded-xl border border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-xs pl-2 pr-3.5 py-1.5 inline-flex items-center gap-2 transition-all"
              >
                <span className="h-7 w-7 rounded-lg bg-[#F1F5F9] text-[#475569] group-hover:bg-[#0F766E] group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-150">
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                <span className="text-[13px] font-semibold text-[#334155] group-hover:text-[#0F172A] whitespace-nowrap">
                  {task.label}
                </span>
              </Link>
            );
          })}
        </section>
      )}

      {/* Actionable Landlord Card: Who Hasn't Paid Yet (Top 5 Unpaid Flats) */}
      {canViewReports && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                {isBn ? 'কারা এখনো ভাড়া দেয়নি' : "Who Hasn't Paid Yet"}
              </h3>
              {unpaidCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-amber-100 text-amber-800 tabular-nums">
                  {unpaidCount} {isBn ? 'টি বিল' : unpaidCount === 1 ? 'bill' : 'bills'}
                </span>
              )}
            </div>

            {canViewDues && (
              <Link
                to="/billing/dues"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
              >
                {isBn ? 'সব বকেয়া দেখুন' : 'Full due list'} <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : topUnpaid.length === 0 ? (
            <div className="px-6 py-8 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left">
              <span className="h-11 w-11 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14.5px] font-bold text-[#0F172A]">
                  {isBn ? 'সব ভাড়া পরিশোধ হয়েছে!' : 'All rent bills are paid!'}
                </p>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  {isBn
                    ? 'এই মুহূর্তে কোনো ফ্ল্যাটে বকেয়া নেই।'
                    : 'No unpaid or overdue invoices right now for this scope.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
                    <th className="px-5 sm:px-6 py-2.5">{isBn ? 'ফ্ল্যাট ও ভবন' : 'Flat & Building'}</th>
                    <th className="px-4 py-2.5">{isBn ? 'ভাড়াটিয়া ও বিল' : 'Tenant & Bill'}</th>
                    <th className="px-4 py-2.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="px-4 py-2.5 text-right">{isBn ? 'বকেয়া টাকা' : 'Due Amount'}</th>
                    <th className="px-5 sm:px-6 py-2.5 text-right">{isBn ? 'দ্রুত পদক্ষেপ' : 'Quick Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {topUnpaid.map((inv) => {
                    const waUrl = buildWhatsAppUrl(inv.tenant_phone, inv, isBn);
                    const overdueDays = Number(inv.days_overdue || 0);
                    const invYm =
                      inv.billing_month
                        ? String(inv.billing_month).slice(0, 7)
                        : null;
                    const monthLabel = invYm
                      ? `${formatMonthShort(invYm, isBn)} ${invYm.slice(0, 4)}`
                      : null;
                    return (
                      <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 sm:px-6 py-3 whitespace-nowrap">
                          <div className="font-bold text-[#0F172A]">
                            {isBn ? `ফ্ল্যাট ${inv.unit_no}` : `Flat ${inv.unit_no}`}
                          </div>
                          <div className="text-[12px] text-[#64748B]">{inv.building_name}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/tenants/${inv.tenant_id}`}
                              className="font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline"
                            >
                              {inv.tenant_name}
                            </Link>
                            {monthLabel && (
                              <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-[#F1F5F9] text-[11px] font-semibold text-[#475569]">
                                {monthLabel}
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[#64748B]">
                            <Link
                              to={`/billing/invoices/${inv.id}`}
                              className="font-mono hover:text-[#0F766E] hover:underline"
                            >
                              {inv.invoice_no}
                            </Link>
                            {inv.tenant_phone ? ` · ${inv.tenant_phone}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {overdueDays > 0 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 tabular-nums">
                              {isBn ? `${overdueDays} দিন বিলম্বিত` : `${overdueDays}d overdue`}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                              {inv.status === 'PARTIAL'
                                ? isBn
                                  ? 'আংশিক পরিশোধ'
                                  : 'Partial'
                                : isBn
                                  ? 'বকেয়া'
                                  : 'Unpaid'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-bold text-[#D97706] text-[14.5px] tabular-nums">
                            {formatMoney(inv.due_amount)}
                          </div>
                          {Number(inv.paid_amount) > 0 && (
                            <div className="text-[11.5px] text-[#64748B] tabular-nums">
                              {isBn ? 'জমা' : 'Paid'} {formatMoney(inv.paid_amount)}
                            </div>
                          )}
                        </td>
                        <td className="px-5 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canCollectPayment && (
                              <button
                                type="button"
                                onClick={() => openCollectModal(inv)}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold transition-colors"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                {isBn ? 'আদায়' : 'Collect'}
                              </button>
                            )}
                            {inv.tenant_phone && (
                              <a
                                href={`tel:${inv.tenant_phone}`}
                                title={isBn ? 'কল করুন' : 'Call tenant'}
                                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] transition-colors"
                              >
                                <Phone className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={isBn ? 'হোয়াটসঅ্যাপ রিমাইন্ডার পাঠান' : 'Send WhatsApp reminder'}
                                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Main Analytics Split: Monthly Rent Collection + Needs Attention */}
      {canViewReports && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Monthly Rent Collection Chart */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                    {isBn ? 'মাসিক ভাড়া আদায়' : 'Monthly Rent Collection'}
                  </h3>
                  {chartRangeLabel && (
                    <span className="text-[12px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-0.5">
                      {chartRangeLabel}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-[13px] font-medium text-[#334155]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                    {isBn ? 'আদায়' : 'Collected'}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    {isBn ? 'বকেয়া' : 'Unpaid'}
                  </span>
                </div>
              </div>

              <div className="h-[250px] w-full">
                {loading ? (
                  <Skeleton className="h-full w-full rounded-xl" />
                ) : !hasChartData ? (
                  <div className="h-full flex flex-col items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center px-4">
                    <p className="text-[14px] font-semibold text-[#0F172A]">
                      {isBn ? 'এখনো কোনো বিলের ইতিহাস নেই' : 'No billing history yet'}
                    </p>
                    <p className="text-[13px] text-[#64748B] mt-1">
                      {isBn
                        ? 'মাসিক বিল তৈরি করলে এখানে ভাড়া আদায়ের হিসাব দেখাবে।'
                        : 'Once you create monthly bills, rent collection will show up here.'}
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={revenueTrendData}
                      margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 13, fontWeight: 600, fill: '#475569' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12.5, fontWeight: 500, fill: '#64748B' }}
                        tickFormatter={formatCompactMoney}
                      />
                      <Tooltip content={<CollectionTooltip />} cursor={{ fill: '#F8FAFC' }} />
                      <Bar
                        dataKey="collected"
                        stackId="rent"
                        name={isBn ? 'আদায়' : 'Collected'}
                        fill="#0D9488"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                      />
                      <Bar
                        dataKey="unpaid"
                        stackId="rent"
                        name={isBn ? 'বকেয়া' : 'Unpaid'}
                        fill="#F59E0B"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#F1F5F9]">
              <div>
                <div className="text-[12.5px] font-medium text-[#64748B]">
                  {isBn ? '৬ মাসে আদায়' : '6-Month Collected'}
                </div>
                <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0F172A] tabular-nums mt-0.5">
                  {formatMoney(chartTotalCollected || monthCollected)}
                </div>
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#64748B]">
                  {isBn ? 'এই মাসের বিল' : 'Billed This Month'}
                </div>
                <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0F172A] tabular-nums mt-0.5">
                  {formatMoney(monthBilled)}
                </div>
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#64748B]">
                  {isBn ? 'আদায়ের হার' : 'Collection Rate'}
                </div>
                <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0D9488] tabular-nums mt-0.5">
                  {collectionRate}%
                </div>
              </div>
            </div>
          </div>

          {/* Right: Needs Attention + Due Breakdown */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                  {isBn ? 'জরুরি কাজ' : 'Needs Attention'}
                </h3>
              </div>
              <div className="space-y-2">
                {attentionItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.key}
                      to={item.to}
                      className="p-2.5 rounded-xl border border-[#F1F5F9] hover:border-[#E2E8F0] bg-[#F8FAFC]/60 hover:bg-[#F8FAFC] flex items-center justify-between gap-3 group transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconTone}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-[13.5px] font-medium text-[#1E293B] truncate">
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`min-w-[26px] h-6 px-2 rounded-full text-[12px] font-bold flex items-center justify-center tabular-nums ${item.pill}`}
                        >
                          {item.count}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#94A3B8] group-hover:text-[#0F172A] transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-[#F1F5F9] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[13.5px] font-bold text-[#0F172A]">
                  {isBn ? 'বকেয়ার বিভাজন' : 'Due Breakdown'}
                </h4>
                {agingTotal > 0 && (
                  <span className="text-[12.5px] font-bold text-[#D97706] tabular-nums">
                    {formatMoney(agingTotal)}
                  </span>
                )}
              </div>
              <div className="space-y-2.5">
                {agingBuckets.map((b) => {
                  const pct = agingTotal > 0 ? Math.round((b.amount / agingTotal) * 100) : 0;
                  return (
                    <div
                      key={b.label}
                      className="grid grid-cols-[84px_1fr_82px] items-center gap-2.5 text-[12.5px]"
                    >
                      <span className="font-medium text-[#475569]">{b.label}</span>
                      <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${b.barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-right font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(b.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lower Split: Your Buildings + Recent Tenants */}
      {canViewReports && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Your Buildings Table */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                {isBn ? 'আপনার ভবনসমূহ' : 'Your Buildings'}
              </h3>
              {canViewBuildings && (
                <Link
                  to="/buildings"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
                >
                  {isBn ? 'সব দেখুন' : 'View all'} <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
                    <th className="px-5 sm:px-6 py-3">{isBn ? 'ভবন' : 'Building'}</th>
                    <th className="px-4 py-3 text-right">{isBn ? 'ফ্ল্যাট' : 'Flats'}</th>
                    <th className="px-4 py-3">{isBn ? 'ভাড়া আছে' : 'Occupancy'}</th>
                    <th className="px-4 py-3 text-right">{isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}</th>
                    <th className="px-5 sm:px-6 py-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {buildings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-[13.5px] text-[#64748B]">
                        {isBn ? 'এখনো কোনো ভবন যোগ করা হয়নি।' : 'No buildings added yet.'}
                      </td>
                    </tr>
                  ) : (
                    buildings.map((b) => {
                      const tot = Number(b.total_units) || 0;
                      const occ = Number(b.occupied_units) || 0;
                      const ratio = tot > 0 ? Math.round((occ / tot) * 100) : 0;
                      const roll = Number(b.monthly_rent_roll || 0);
                      const bStyle = getBuildingBadgeStyle(b);
                      return (
                        <tr key={b.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="px-5 sm:px-6 py-3.5 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <span
                                className={`h-9 w-9 rounded-lg text-[11.5px] font-bold flex items-center justify-center shrink-0 ${bStyle.avatar}`}
                              >
                                {bStyle.monogram}
                              </span>
                              <div>
                                <div className="font-bold text-[#0F172A]">{b.name}</div>
                                <div className="text-[12px] text-[#64748B]">
                                  {b.upazila || b.district || formatEntityId('building', b.id)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-medium tabular-nums text-[#334155] whitespace-nowrap">
                            {occ} / {tot}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="flex items-center gap-2.5 min-w-[120px]">
                              <div className="w-20 h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0D9488]"
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                              <span className="text-[12.5px] font-bold text-[#0F172A] tabular-nums">
                                {ratio}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                            {formatMoney(roll)}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5 text-right whitespace-nowrap">
                            <Link
                              to={`/buildings/${b.id}`}
                              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
                            >
                              {isBn ? 'খুলুন' : 'Open'} <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Recent Tenants */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                {isBn ? 'সাম্প্রতিক ভাড়াটিয়া' : 'Recent Tenants'}
              </h3>
              {canViewTenants && (
                <Link
                  to="/tenants"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
                >
                  {isBn ? 'সব দেখুন' : 'View all'} <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {recentTenants.length === 0 ? (
              <p className="text-[13.5px] text-[#64748B] text-center py-8 my-auto">
                {isBn ? 'এখনো কোনো ভাড়াটিয়া যোগ করা হয়নি।' : 'No tenants added yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {recentTenants.map((t, idx) => {
                  const init = String(t.full_name || 'R')
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase();
                  return (
                    <Link
                      key={t.id}
                      to={`/tenants/${t.id}`}
                      className="py-3 -mx-2 px-2 rounded-xl hover:bg-[#F8FAFC] flex items-center justify-between gap-2.5 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-9 w-9 rounded-full text-[12px] font-bold flex items-center justify-center shrink-0 ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {init}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                            {t.full_name}
                          </div>
                          <div className="text-[12px] text-[#64748B] truncate">
                            {t.unit_no ? `${isBn ? 'ফ্ল্যাট' : 'Flat'} ${t.unit_no} · ` : ''}
                            <span className="font-mono">{formatEntityId('tenant', t.id)}</span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        status={
                          t.status === 'REJECTED'
                            ? 'REJECTED'
                            : t.nid_verified
                              ? 'ACTIVE'
                              : 'PENDING'
                        }
                        label={
                          t.status === 'REJECTED'
                            ? isBn
                              ? 'বাতিল'
                              : 'Rejected'
                            : t.nid_verified
                              ? isBn
                                ? 'যাচাইকৃত'
                                : 'Verified'
                              : isBn
                                ? 'অপেক্ষমাণ'
                                : 'Pending'
                        }
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Quick Collect Payment Modal */}
      <Dialog open={Boolean(collectInvoice)} onOpenChange={(open) => !open && setCollectInvoice(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold font-display text-[#0F172A]">
              {isBn ? 'দ্রুত ভাড়া আদায়' : 'Quick Collect Rent'}
            </DialogTitle>
            <DialogDescription>
              {collectInvoice
                ? isBn
                  ? `ফ্ল্যাট ${collectInvoice.unit_no} (${collectInvoice.building_name}) · ${collectInvoice.tenant_name}`
                  : `Flat ${collectInvoice.unit_no} (${collectInvoice.building_name}) · ${collectInvoice.tenant_name}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {collectInvoice && (
            <form onSubmit={handleQuickCollect} className="space-y-4 mt-1">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between text-[13.5px]">
                <div>
                  <div className="text-[12px] text-[#64748B]">
                    {isBn ? 'বিল নম্বর' : 'Invoice No.'}
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A]">
                    {collectInvoice.invoice_no}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[12px] text-[#64748B]">
                    {isBn ? 'মোট বকেয়া' : 'Remaining Due'}
                  </div>
                  <div className="text-[16px] font-bold text-[#D97706] tabular-nums">
                    {formatMoney(collectInvoice.due_amount)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'আদায়ের পরিমাণ (৳)' : 'Amount Received (৳)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={Number(collectInvoice.due_amount)}
                  required
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[14px] font-semibold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setCollectMethod(m.value)}
                      className={`h-9 rounded-xl border text-[12.5px] font-semibold transition-colors ${
                        collectMethod === m.value
                          ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                          : 'bg-white border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {isBn ? m.labelBn : m.label}
                    </button>
                  ))}
                </div>
              </div>

              {collectMethod !== 'CASH' && (
                <div>
                  <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                    {isBn ? 'ট্রানজেকশন / রেফারেন্স নম্বর' : 'Transaction / Reference No.'}
                  </label>
                  <input
                    type="text"
                    value={collectRef}
                    onChange={(e) => setCollectRef(e.target.value)}
                    placeholder={isBn ? 'যেমন: TrxID 8A92...' : 'e.g. TrxID or Bank Ref'}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'নোট (ঐচ্ছিক)' : 'Note (optional)'}
                </label>
                <input
                  type="text"
                  value={collectNote}
                  onChange={(e) => setCollectNote(e.target.value)}
                  placeholder={isBn ? 'যেমন: হাতে নগদ গ্রহণ করা হয়েছে' : 'e.g. Received in cash from tenant'}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCollectInvoice(null)}
                  disabled={collecting}
                  className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[13.5px] font-semibold text-[#334155] transition-colors"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={collecting}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold shadow-sm transition-colors disabled:opacity-60"
                >
                  {collecting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isBn ? 'পেমেন্ট নিশ্চিত করুন' : 'Confirm Payment'}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
