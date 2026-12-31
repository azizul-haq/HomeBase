import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope, getBuildingBadgeStyle } from '@/context/BuildingScopeContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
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
} from 'lucide-react';

function formatMonthLabel(ym) {
  if (!ym || typeof ym !== 'string') return ym || '';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short' });
}

function formatCurrentMonthYear() {
  return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getGreeting() {
  const hour = new Date().getHours();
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

export default function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId, activeBuilding } = useBuildingScope();
  const isOwner = user?.role === 'OWNER';
  const canViewReports = isOwner || hasPermission('report.view');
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

  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [duesSummary, setDuesSummary] = useState(null);
  const [expiringCount, setExpiringCount] = useState(0);
  const [workOrderStats, setWorkOrderStats] = useState({ open: 0, emergency: 0, inProgress: 0 });
  const [pendingKycCount, setPendingKycCount] = useState(0);
  const [recentTenants, setRecentTenants] = useState([]);
  const [scopedTenantCount, setScopedTenantCount] = useState(null);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedAt, setLoadedAt] = useState(() => new Date());

  const fetchDashboardData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const bParam = selectedBuildingId !== 'ALL' ? `&building_id=${selectedBuildingId}` : '';
        const bQuery = selectedBuildingId !== 'ALL' ? `?building_id=${selectedBuildingId}` : '';

        const [sumRes, chartRes, duesRes, expRes, maintRes, tenantsRes, bldRes] =
          await Promise.allSettled([
            canViewReports ? api.get(`/dashboard/summary${bQuery}`) : Promise.resolve(null),
            canViewReports ? api.get(`/dashboard/charts${bQuery}`) : Promise.resolve(null),
            canViewDues ? api.get(`/invoices/dues${bQuery}`) : Promise.resolve(null),
            canViewAgreements
              ? api.get(`/agreements?expiring_within=60&limit=100${bParam}`)
              : Promise.resolve(null),
            canViewMaintenance ? api.get(`/maintenance?limit=100${bParam}`) : Promise.resolve(null),
            canViewTenants ? api.get(`/tenants?limit=100${bParam}`) : Promise.resolve(null),
            canViewBuildings ? api.get('/buildings?limit=20') : Promise.resolve(null),
          ]);

        if (sumRes.status === 'fulfilled' && sumRes.value) setSummary(sumRes.value?.data || null);
        if (chartRes.status === 'fulfilled' && chartRes.value) setCharts(chartRes.value?.data || null);
        if (duesRes.status === 'fulfilled' && duesRes.value) {
          setDuesSummary(duesRes.value?.data?.summary || null);
        }
        if (expRes.status === 'fulfilled' && expRes.value) {
          const list = expRes.value?.data?.data || expRes.value?.data || [];
          setExpiringCount(Array.isArray(list) ? list.length : 0);
        }
        if (maintRes.status === 'fulfilled' && maintRes.value) {
          const rows = maintRes.value?.data?.data || maintRes.value?.data || [];
          const list = Array.isArray(rows) ? rows : [];
          const openRows = list.filter(
            (r) =>
              !['RESOLVED', 'COMPLETED', 'CANCELLED', 'CLOSED'].includes(
                String(r.status || '').toUpperCase()
              )
          );
          setWorkOrderStats({
            open: openRows.length,
            emergency: openRows.filter(
              (r) => ['EMERGENCY', 'URGENT'].includes(String(r.priority || '').toUpperCase())
            ).length,
            inProgress: openRows.filter(
              (r) => String(r.status || '').toUpperCase() === 'IN_PROGRESS'
            ).length,
          });
        }
        if (tenantsRes.status === 'fulfilled' && tenantsRes.value) {
          const rows = tenantsRes.value?.data?.data || tenantsRes.value?.data || [];
          const list = Array.isArray(rows) ? rows : [];
          setScopedTenantCount(
            list.filter((t) => String(t.status || '').toUpperCase() === 'ACTIVE').length
          );
          setPendingKycCount(
            list.filter((t) => String(t.status || '').toUpperCase() === 'PENDING' || !t.nid_verified)
              .length
          );
          setRecentTenants(
            [...list]
              .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
              .slice(0, 5)
          );
        }
        if (bldRes.status === 'fulfilled' && bldRes.value) {
          const rows = bldRes.value?.data?.data || bldRes.value?.data || [];
          const allBlds = Array.isArray(rows) ? rows : [];
          setBuildings(
            selectedBuildingId !== 'ALL'
              ? allBlds.filter((b) => String(b.id) === String(selectedBuildingId))
              : allBlds
          );
        }

        setLoadedAt(new Date());
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      canViewReports,
      canViewDues,
      canViewAgreements,
      canViewMaintenance,
      canViewTenants,
      canViewBuildings,
      selectedBuildingId,
    ]
  );

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const portfolio = summary?.portfolio || {};
  const financials = summary?.financials || {};
  const scopedBuilding =
    selectedBuildingId !== 'ALL'
      ? activeBuilding || buildings.find((b) => String(b.id) === String(selectedBuildingId))
      : null;
  const totalBuildings = scopedBuilding ? 1 : Number(portfolio.total_buildings || buildings.length || 0);
  const totalUnits = scopedBuilding
    ? Number(scopedBuilding.total_units || 0)
    : Number(portfolio.total_units || 0);
  const occupiedUnits = scopedBuilding
    ? Number(scopedBuilding.occupied_units || 0)
    : Number(portfolio.occupied_units || 0);
  const vacantUnits = scopedBuilding
    ? Math.max(0, totalUnits - occupiedUnits)
    : Number(portfolio.vacant_units || 0);
  const maintenanceUnits = Math.max(0, totalUnits - occupiedUnits - vacantUnits);
  const occupancyRate = scopedBuilding
    ? (totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0)
    : Number(portfolio.occupancy_rate || 0);
  const activeTenants = scopedBuilding && scopedTenantCount !== null
    ? scopedTenantCount
    : Number(portfolio.active_tenants || 0);
  const monthBilled = Number(financials.current_month_billed || 0);
  const monthCollected = Number(financials.current_month_collected || 0);
  const collectionRate = Number(financials.collection_rate || 0);
  const totalDues = Number(financials.total_outstanding_dues || 0);
  const monthExpenses = Number(financials.current_month_expenses || 0);
  const noi = Number(financials.net_operating_income || 0);
  const unpaidCount = Number(duesSummary?.total_invoices || 0);

  const revenueTrendData = useMemo(
    () =>
      (charts?.revenue_trend || []).map((item) => {
        const billed = Number(item.billed || 0);
        const collected = Number(item.collected || 0);
        return {
          label: formatMonthLabel(item.month),
          collected,
          unpaid: Math.max(0, billed - collected),
          billed,
        };
      }),
    [charts]
  );

  const hasChartData = revenueTrendData.some((d) => d.collected > 0 || d.unpaid > 0);
  const chartTotalCollected = revenueTrendData.reduce((s, d) => s + d.collected, 0);
  const agingBuckets = [
    { label: '1–30 days', amount: Number(duesSummary?.bucket_1_30 || 0) },
    { label: '31–60 days', amount: Number(duesSummary?.bucket_31_60 || 0) },
    { label: '61–90 days', amount: Number(duesSummary?.bucket_61_90 || 0) },
    { label: '90+ days', amount: Number(duesSummary?.bucket_90_plus || 0) },
  ];
  const agingTotal = agingBuckets.reduce((s, b) => s + b.amount, 0);

  const attentionItems = [
    canViewDues && {
      key: 'dues',
      count: unpaidCount,
      label: 'Unpaid rent & utility bills',
      to: '/billing/dues',
      icon: Clock,
      iconTone: unpaidCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-400',
      pill: unpaidCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500',
    },
    canViewMaintenance && {
      key: 'mnt',
      count: workOrderStats.open,
      label: 'Open repair requests',
      to: '/operations/maintenance',
      icon: Wrench,
      iconTone: workOrderStats.open > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-400',
      pill: workOrderStats.open > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500',
    },
    canViewAgreements && {
      key: 'exp',
      count: expiringCount,
      label: 'Leases ending in 60 days',
      to: '/agreements',
      icon: FileText,
      iconTone: expiringCount > 0 ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-400',
      pill: expiringCount > 0 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500',
    },
    canViewTenants && {
      key: 'kyc',
      count: pendingKycCount,
      label: 'Pending tenant NID checks',
      to: '/tenants?nid_verified=false',
      icon: ShieldCheck,
      iconTone: pendingKycCount > 0 ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400',
      pill: pendingKycCount > 0 ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500',
    },
  ].filter(Boolean);

  const quickTasks = [
    {
      label: 'Collect Rent',
      hint: 'Record payment & receipt',
      to: '/billing/payments',
      icon: CreditCard,
      tone: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
      perm: 'payment.collect',
    },
    {
      label: 'Monthly Bills',
      hint: 'Generate or review bills',
      to: '/billing/invoices',
      icon: Receipt,
      tone: 'bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
      perm: 'invoice.manage',
    },
    {
      label: 'Meter Readings',
      hint: 'Enter electricity & gas',
      to: '/billing/meter-readings',
      icon: Gauge,
      tone: 'bg-amber-50 text-amber-700 group-hover:bg-amber-500 group-hover:text-white',
      perm: 'meter.enter',
    },
    {
      label: 'New Move-In',
      hint: 'Assign flat & lease',
      to: '/move-in',
      icon: UserPlus,
      tone: 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
      perm: 'agreement.manage',
    },
    {
      label: 'Add Expense',
      hint: 'Log repair or staff cost',
      to: '/expenses',
      icon: Wallet,
      tone: 'bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white',
      perm: 'expense.manage',
    },
    {
      label: 'Repairs',
      hint: 'Assign plumber or tech',
      to: '/operations/maintenance',
      icon: Wrench,
      tone: 'bg-rose-50 text-rose-700 group-hover:bg-rose-600 group-hover:text-white',
      perm: 'maintenance.manage',
    },
  ].filter((a) => isOwner || hasPermission(a.perm));

  const buildingLabel = scopedBuilding
    ? scopedBuilding.name
    : `All ${totalBuildings} ${totalBuildings === 1 ? 'Building' : 'Buildings'}`;

  const firstName = String(user?.name || 'Owner').trim();

  return (
    <div className="space-y-6">
      {/* Friendly Welcome & Context Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[24px] font-bold font-display text-[#0F172A] tracking-[-0.02em] leading-snug">
            {getGreeting()}, {firstName}
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[13px] text-[#475569]">
            <span className="font-semibold text-[#0F172A]">{formatCurrentMonthYear()}</span>
            <span className="text-[#CBD5E1]">•</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-[12.5px] font-medium text-[#1E293B]">
              <Building2 className="h-3.5 w-3.5 text-[#0F766E]" />
              {buildingLabel}
            </span>
            <span className="text-[12.5px] text-[#64748B] tabular-nums">
              Updated {formatLoadedTime(loadedAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[13.5px] font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 text-[#64748B] ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {(isOwner || hasPermission('payment.collect')) && (
            <Link
              to="/billing/payments"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold shadow-sm whitespace-nowrap transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              Collect Rent
            </Link>
          )}
        </div>
      </div>

      {/* Getting Started Checklist (only for brand-new owners with 0 buildings) */}
      {!loading && canViewReports && totalBuildings === 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
              Set up your first building
            </h3>
            <p className="text-[13.5px] text-[#64748B] mt-0.5">
              Complete these four steps to start tracking flats, tenants, meter readings, and monthly rent.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { step: '1', title: 'Add a building', desc: 'Name, address, and floor count', to: '/buildings' },
              { step: '2', title: 'Add flats', desc: 'Create flat numbers and monthly rent', to: '/units' },
              { step: '3', title: 'Add tenants', desc: 'Save phone number and NID details', to: '/tenants' },
              { step: '4', title: 'Start move-in', desc: 'Create lease and send monthly bills', to: '/move-in' },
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
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4 Main Summary Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[148px] rounded-2xl" />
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
                <p className="text-[13px] font-semibold text-[#64748B]">Occupied Flats</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none">
                    {occupiedUnits}
                  </span>
                  <span className="text-[16px] font-semibold text-[#94A3B8] tabular-nums">
                    / {totalUnits}
                  </span>
                </div>
              </div>
              <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-100 text-[#0F766E] flex items-center justify-center shrink-0">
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
                  {vacantUnits} vacant{maintenanceUnits > 0 ? ` · ${maintenanceUnits} repair` : ''}
                </span>
                <span className="font-bold text-[#0F766E] tabular-nums">{occupancyRate}% full</span>
              </div>
            </div>
          </Link>

          {/* 2. Rent Collected This Month */}
          <Link
            to="/billing/payments"
            className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#64748B]">Rent Collected</p>
                <div className="mt-2 text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none truncate">
                  {formatMoney(monthCollected)}
                </div>
              </div>
              <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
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
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[#64748B] tabular-nums">
                  of {formatMoney(monthBilled)} billed
                </span>
                <span className="font-bold text-emerald-700 tabular-nums">{collectionRate}%</span>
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
                <p className="text-[13px] font-semibold text-[#64748B]">Total Unpaid Dues</p>
                <div
                  className={`mt-2 text-[28px] font-extrabold font-display tabular-nums tracking-[-0.025em] leading-none truncate ${
                    totalDues > 0 ? 'text-[#D97706]' : 'text-[#0F172A]'
                  }`}
                >
                  {formatMoney(totalDues)}
                </div>
              </div>
              <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5" strokeWidth={2} />
              </div>
            </div>

            <div className="mt-4 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12.5px]">
              <span className="text-[#64748B] tabular-nums">
                {unpaidCount} unpaid {unpaidCount === 1 ? 'bill' : 'bills'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#D97706] group-hover:translate-x-0.5 transition-transform">
                View due list <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          {/* 4. Net Balance (This Month) */}
          <Link
            to="/reports"
            className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md p-5 flex flex-col justify-between transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#64748B]">Net Income (Month)</p>
                <div className="mt-2 text-[28px] font-extrabold font-display text-[#0F172A] tabular-nums tracking-[-0.025em] leading-none truncate">
                  {formatMoney(noi)}
                </div>
              </div>
              <div className="h-11 w-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <TrendingUp className="h-5 w-5" strokeWidth={2} />
              </div>
            </div>

            <div className="mt-4 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12.5px]">
              <span className="text-[#64748B] tabular-nums">
                Expenses: {formatMoney(monthExpenses)}
              </span>
              <span className="font-semibold text-[#334155] tabular-nums">
                {activeTenants} {activeTenants === 1 ? 'tenant' : 'tenants'}
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* Quick Tasks Strip — Daily Landlord Shortcuts */}
      {quickTasks.length > 0 && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickTasks.map((task) => {
            const Icon = task.icon;
            return (
              <Link
                key={task.to}
                to={task.to}
                className="group bg-white rounded-xl border border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-sm px-3.5 py-3 flex items-center gap-3 transition-all"
              >
                <span
                  className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${task.tone}`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#0F172A] truncate leading-tight">
                    {task.label}
                  </div>
                  <div className="text-[11.5px] text-[#64748B] truncate mt-0.5 leading-tight">
                    {task.hint}
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* Main Analytics Split: Monthly Rent Collection + Needs Attention */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Monthly Rent Collection Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                  Monthly Rent Collection
                </h3>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  Collected rent vs unpaid balance over the last 6 months
                </p>
              </div>
              <div className="flex items-center gap-4 text-[13px] font-medium text-[#334155]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" /> Collected
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Unpaid
                </span>
              </div>
            </div>

            <div className="h-[250px] w-full">
              {loading ? (
                <Skeleton className="h-full w-full rounded-xl" />
              ) : !hasChartData ? (
                <div className="h-full flex flex-col items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center px-4">
                  <p className="text-[14px] font-semibold text-[#0F172A]">No billing history yet</p>
                  <p className="text-[13px] text-[#64748B] mt-1">
                    Once you create monthly bills, rent collection will show up here.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueTrendData}
                    barGap={6}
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
                      name="Collected"
                      fill="#0D9488"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="unpaid"
                      name="Unpaid"
                      fill="#F59E0B"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#F1F5F9]">
            <div>
              <div className="text-[12.5px] font-medium text-[#64748B]">6-Month Collected</div>
              <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0F172A] tabular-nums mt-0.5">
                {formatMoney(chartTotalCollected || monthCollected)}
              </div>
            </div>
            <div>
              <div className="text-[12.5px] font-medium text-[#64748B]">Billed This Month</div>
              <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0F172A] tabular-nums mt-0.5">
                {formatMoney(monthBilled)}
              </div>
            </div>
            <div>
              <div className="text-[12.5px] font-medium text-[#64748B]">Collection Rate</div>
              <div className="text-[18px] sm:text-[20px] font-bold font-display text-[#0D9488] tabular-nums mt-0.5">
                {collectionRate}%
              </div>
            </div>
          </div>
        </div>

        {/* Right: Needs Attention + Overdue by Age */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                Needs Attention
              </h3>
              <span className="text-[12px] font-medium text-[#64748B]">Action items</span>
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
                Overdue by Age
              </h4>
              {agingTotal > 0 && (
                <span className="text-[12.5px] font-bold text-[#D97706] tabular-nums">
                  {formatMoney(agingTotal)}
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              {agingBuckets.map((b, idx) => {
                const pct = agingTotal > 0 ? Math.round((b.amount / agingTotal) * 100) : 0;
                const barColor = idx < 2 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
                return (
                  <div
                    key={b.label}
                    className="grid grid-cols-[78px_1fr_82px] items-center gap-2.5 text-[12.5px]"
                  >
                    <span className="font-medium text-[#475569]">{b.label}</span>
                    <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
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

      {/* Lower Split: Your Buildings + Recent Tenants */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Your Buildings Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
            <div>
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                Your Buildings
              </h3>
              <p className="text-[12.5px] text-[#64748B] mt-0.5">
                Occupancy and monthly rent across your properties
              </p>
            </div>
            {canViewBuildings && (
              <Link
                to="/buildings"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
              >
                View all <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
                  <th className="px-5 sm:px-6 py-3">Building</th>
                  <th className="px-4 py-3 text-right">Flats</th>
                  <th className="px-4 py-3">Occupancy</th>
                  <th className="px-4 py-3 text-right">Monthly Rent</th>
                  <th className="px-5 sm:px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {buildings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-[13.5px] text-[#64748B]">
                      No buildings added yet.
                    </td>
                  </tr>
                ) : (
                  buildings.slice(0, 6).map((b) => {
                    const tot = Number(b.total_units) || 0;
                    const occ = Number(b.occupied_units) || 0;
                    const ratio = tot > 0 ? Math.round((occ / tot) * 100) : 0;
                    const roll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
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
                            Open <ChevronRight className="h-3.5 w-3.5" />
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
            <div>
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                Recent Tenants
              </h3>
              <p className="text-[12.5px] text-[#64748B] mt-0.5">
                Latest residents added
              </p>
            </div>
            {canViewTenants && (
              <Link
                to="/tenants"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#123B36] hover:underline"
              >
                View all <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {recentTenants.length === 0 ? (
            <p className="text-[13.5px] text-[#64748B] text-center py-8 my-auto">
              No tenants added yet.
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
                          {t.unit_no ? `Flat ${t.unit_no} · ` : ''}
                          <span className="font-mono">{formatEntityId('tenant', t.id)}</span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      status={t.status === 'REJECTED' ? 'REJECTED' : t.nid_verified ? 'ACTIVE' : 'PENDING'}
                      label={t.status === 'REJECTED' ? 'Rejected' : t.nid_verified ? 'Verified' : 'Pending'}
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
