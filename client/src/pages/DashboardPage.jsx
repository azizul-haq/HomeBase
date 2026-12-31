import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { KpiCard } from '@/components/ui/KpiCard';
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
  Home,
  Users,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  CalendarClock,
  UserCheck,
  Wrench,
  Building2,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  UserPlus,
  CreditCard,
  Gauge,
  BarChart3,
  Bell,
} from 'lucide-react';

function formatMonthLabel(ym) {
  if (!ym || typeof ym !== 'string') return ym || '';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short' });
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
    <div className="bg-white border border-[#D8E5DF] rounded-xl shadow-[0_10px_24px_-6px_rgba(18,59,54,0.18)] px-3.5 py-2.5 text-[12px]">
      <div className="font-bold text-[#0C2522] mb-1.5">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[#425B57]">
            <span
              className="h-2.5 w-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-[#0C2522] tabular-nums">
            {formatMoney(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

const AVATAR_TONES = [
  'bg-[#E4EEEA] text-[#123B36] border border-[#A9CDB8]/60',
  'bg-[#EFF6FF] text-[#2563EB] border border-blue-200/70',
  'bg-[#E4EEEA] text-[#2E7D6D] border border-[#A9CDB8]/60',
  'bg-amber-50 text-amber-700 border border-amber-200/70',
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

  const revenueTrendData = useMemo(
    () =>
      (charts?.revenue_trend || []).map((item) => {
        const billed = Number(item.billed || 0);
        const collected = Number(item.collected || 0);
        return {
          label: formatMonthLabel(item.month),
          collected,
          pending: Math.max(0, billed - collected),
          billed,
        };
      }),
    [charts]
  );

  const hasChartData = revenueTrendData.some((d) => d.collected > 0 || d.pending > 0);
  const chartTotalCollected = revenueTrendData.reduce((s, d) => s + d.collected, 0);
  const agingBuckets = [
    { label: '1–30 days', amount: Number(duesSummary?.bucket_1_30 || 0) },
    { label: '31–60 days', amount: Number(duesSummary?.bucket_31_60 || 0) },
    { label: '61–90 days', amount: Number(duesSummary?.bucket_61_90 || 0) },
    { label: '90+ days', amount: Number(duesSummary?.bucket_90_plus || 0) },
  ];
  const agingTotal = agingBuckets.reduce((s, b) => s + b.amount, 0);

  const alerts = [
    canViewTenants && {
      key: 'kyc',
      count: pendingKycCount,
      label: 'Pending KYC & NID reviews',
      to: '/tenants?nid_verified=false',
      chip: 'bg-sky-50 text-sky-800 border border-sky-200/70',
    },
    canViewDues && {
      key: 'dues',
      count: Number(duesSummary?.total_invoices || 0),
      label: 'Unpaid / overdue invoices',
      to: '/billing/dues',
      chip: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    },
    canViewMaintenance && {
      key: 'mnt',
      count: workOrderStats.open,
      label: 'Open maintenance work orders',
      to: '/operations/maintenance',
      chip: 'bg-rose-50 text-rose-800 border border-rose-200/70',
    },
    canViewAgreements && {
      key: 'exp',
      count: expiringCount,
      label: 'Leases ending in 60 days',
      to: '/agreements',
      chip: 'bg-[#E4EEEA] text-[#123B36] border border-[#A9CDB8]',
    },
  ].filter(Boolean);

  const quickActions = [
    {
      label: 'Move-In Wizard',
      to: '/move-in',
      icon: UserPlus,
      perm: 'agreement.manage',
      chip: 'bg-[#E4EEEA] text-[#123B36]',
    },
    {
      label: 'Collect Payment',
      to: '/billing/payments',
      icon: CreditCard,
      perm: 'payment.collect',
      chip: 'bg-[#E4EEEA] text-[#2E7D6D]',
    },
    {
      label: 'Meter Readings',
      to: '/billing/meter-readings',
      icon: Gauge,
      perm: 'meter.enter',
      chip: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Monthly Rent Run',
      to: '/billing/invoices',
      icon: Receipt,
      perm: 'invoice.manage',
      chip: 'bg-[#E4EEEA] text-[#123B36]',
    },
    {
      label: 'Work Orders',
      to: '/operations/maintenance',
      icon: Wrench,
      perm: 'maintenance.manage',
      chip: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Reports Library',
      to: '/reports',
      icon: BarChart3,
      perm: 'report.view',
      chip: 'bg-violet-50 text-violet-700',
    },
  ].filter((a) => isOwner || hasPermission(a.perm));

  return (
    <div className="space-y-5">
      {/* New Owner Getting Started Checklist */}
      {!loading && canViewReports && totalBuildings === 0 && (
        <section className="bg-white rounded-2xl border border-[#D8E5DF] border-l-4 border-l-[#3E8E7E] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-5 space-y-4">
          <div>
            <h2 className="text-[15.5px] font-bold font-display text-[#0C2522]">
              Welcome to HomeBase — Getting Started
            </h2>
            <p className="text-[12.5px] text-[#55706C] mt-0.5">
              Set up your first property in four quick steps to start tracking leases, meters, and rent.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '1', title: 'Add your first building', desc: 'Name, address & floors', to: '/buildings' },
              { step: '2', title: 'Generate units', desc: 'Bulk-create flats & base rent', to: '/units' },
              { step: '3', title: 'Register or invite tenant', desc: 'Capture NID & contacts', to: '/tenants' },
              { step: '4', title: 'Move-In & billing', desc: 'Create lease & generate bills', to: '/move-in' },
            ].map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="group rounded-xl border border-[#D8E5DF] bg-[#F7FAF8] hover:bg-[#E4EEEA]/65 hover:border-[#3E8E7E] p-3.5 transition-all flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-[#123B36] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <div className="text-[12.5px] font-bold text-[#0C2522]">{item.title}</div>
                    <div className="text-[11px] text-[#55706C] mt-0.5">{item.desc}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3E8E7E] group-hover:text-[#123B36] self-end">
                  Open <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 1. Executive Forest Portfolio Hero Summary Strip */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#123B36] via-[#15453F] to-[#1B554D] rounded-2xl p-5 sm:p-6 text-white border border-[#25635A] shadow-[0_14px_36px_-12px_rgba(18,59,54,0.38)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#3E8E7E]/25 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#A9CDB8]/20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] sm:text-[21px] font-bold font-display tracking-[-0.02em] text-white">
                Executive Portfolio Overview
              </h2>
              {scopedBuilding && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3E8E7E]/30 border border-[#A9CDB8]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#E4EEEA]">
                  <Building2 className="h-3 w-3 text-[#A9CDB8]" />
                  {scopedBuilding.name}
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-[#C8DFD6] mt-0.5">
              Live occupancy, monthly collections, overdue dues, and net operating income
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11.5px] text-[#A9CDB8] tabular-nums hidden sm:inline">
              Updated {formatLoadedTime(loadedAt)}
            </span>
            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#A9CDB8]/25 bg-white/[0.08] hover:bg-white/[0.15] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#A9CDB8] ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="relative grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[
            { label: 'OCCUPANCY TODAY', val: loading ? '—' : `${occupancyRate}%`, accent: true },
            { label: 'BILLED THIS MONTH', val: loading ? '—' : formatMoney(monthBilled) },
            { label: 'COLLECTION RATE', val: loading ? '—' : `${collectionRate}%`, accent: true },
            {
              label: 'TOTAL UNPAID',
              val: loading ? '—' : formatMoney(totalDues),
              note: 'All months incl. upcoming',
            },
            { label: 'NET OPERATING INCOME', val: loading ? '—' : formatMoney(noi), span: true },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-xl bg-white/[0.07] border border-[#A9CDB8]/20 px-4 py-3 backdrop-blur-sm ${
                item.span ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
                {item.label}
              </div>
              <div
                className={`mt-1.5 text-[20px] sm:text-[22px] font-bold font-display tabular-nums leading-tight ${
                  item.accent ? 'text-[#E4EEEA]' : 'text-white'
                }`}
              >
                {item.val}
              </div>
              {item.note && (
                <div className="text-[10.5px] text-[#C8DFD6]/85 mt-0.5 truncate">{item.note}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. Four Airy Primary KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            label="UNITS OCCUPIED"
            value={`${occupiedUnits} / ${totalUnits}`}
            subtitle={`${vacantUnits} vacant across ${totalBuildings} building(s)`}
            icon={Home}
            highlight
          />
          <KpiCard
            label="ACTIVE RESIDENTS"
            value={activeTenants}
            subtitle="Verified tenants with active leases"
            icon={Users}
            accent="teal"
          />
          <KpiCard
            label="CASH COLLECTED"
            value={formatMoney(monthCollected)}
            subtitle={`${collectionRate}% collected this month`}
            icon={CheckCircle2}
            accent="emerald"
          />
          <KpiCard
            label="NET OPERATING INCOME"
            value={formatMoney(noi)}
            subtitle={`After ${formatMoney(monthExpenses)} operating spend`}
            icon={ShieldCheck}
            accent="indigo"
          />
        </section>
      )}

      {/* 2B. Quick Actions Bar */}
      {quickActions.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-bold font-display text-[#0C2522]">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.to}
                  to={act.to}
                  className="group rounded-xl border border-[#D8E5DF] bg-[#F7FAF8]/60 hover:border-[#3E8E7E] hover:bg-[#E4EEEA]/55 hover:-translate-y-0.5 hover:shadow-sm px-3 py-3 flex items-center gap-2.5 transition-all duration-150"
                >
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${act.chip}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[12px] font-semibold text-[#0C2522] group-hover:text-[#123B36] leading-tight truncate">
                    {act.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. 8/4 Analytics & Live Action Alerts Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Rent Collection Analytics */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="text-[16px] font-bold font-display text-[#0C2522]">
                  Rent Collection Analytics
                </h2>
                <p className="text-[12px] text-[#55706C] mt-0.5">
                  Monthly collected revenue vs remaining unpaid balance (BDT ৳)
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11.5px] font-medium text-[#425B57]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3E8E7E]" /> Collected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FDA4AF]" /> Pending
                </span>
              </div>
            </div>

            <div className="h-[240px] w-full">
              {loading ? (
                <Skeleton className="h-full w-full rounded-xl" />
              ) : !hasChartData ? (
                <div className="h-full flex flex-col items-center justify-center rounded-xl bg-[#F7FAF8] border border-[#E4EEEA] text-center px-4">
                  <p className="text-[13px] font-semibold text-[#123B36]">No billing history yet</p>
                  <p className="text-[11.5px] text-[#55706C] mt-0.5">
                    Generate monthly invoices to visualize rent collection analytics.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueTrendData}
                    margin={{ top: 8, right: 6, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E8F0EC" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fontWeight: 500, fill: '#55706C' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fontWeight: 500, fill: '#55706C' }}
                      tickFormatter={formatCompactMoney}
                    />
                    <Tooltip content={<CollectionTooltip />} cursor={{ fill: '#F2F7F5' }} />
                    <Bar
                      dataKey="collected"
                      name="Collected"
                      stackId="rent"
                      fill="#3E8E7E"
                      radius={[0, 0, 6, 6]}
                      maxBarSize={42}
                    />
                    <Bar
                      dataKey="pending"
                      name="Pending"
                      stackId="rent"
                      fill="#FECDD3"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 3 Bold Bottom Summary Numbers */}
          <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#E4EEEA] text-center">
            <div>
              <div className="text-[18px] sm:text-[22px] font-bold font-display text-[#123B36] tabular-nums">
                {formatMoney(chartTotalCollected || monthCollected)}
              </div>
              <div className="text-[11.5px] font-medium text-[#55706C] mt-0.5">
                Total Collected
              </div>
            </div>
            <div>
              <div className="text-[18px] sm:text-[22px] font-bold font-display text-amber-600 tabular-nums">
                {formatMoney(totalDues)}
              </div>
              <div className="text-[11.5px] font-medium text-[#55706C] mt-0.5">
                Outstanding Dues
              </div>
            </div>
            <div>
              <div className="text-[18px] sm:text-[22px] font-bold font-display text-[#3E8E7E] tabular-nums">
                {collectionRate}%
              </div>
              <div className="text-[11.5px] font-medium text-[#55706C] mt-0.5">
                Collection Rate
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Action Alerts & Delinquency Panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h2 className="text-[15.5px] font-bold font-display text-[#0C2522] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#3E8E7E]" />
              Live Action Alerts
            </h2>

            <div className="space-y-2.5">
              {alerts.map((a) => (
                <Link
                  key={a.key}
                  to={a.to}
                  className="rounded-xl bg-[#F7FAF8] border border-[#E4EEEA] hover:bg-[#E4EEEA]/65 hover:border-[#A9CDB8] p-3 flex items-center gap-3 transition-all"
                >
                  <span
                    className={`h-8 min-w-[32px] px-2 rounded-lg text-[12px] font-bold flex items-center justify-center tabular-nums shrink-0 ${a.chip}`}
                  >
                    {a.count}
                  </span>
                  <span className="text-[12.5px] font-medium text-[#0C2522] flex-1 truncate">
                    {a.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#55706C] shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4EEEA] space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#425B57]">
              Delinquency Aging
            </div>
            {agingBuckets.map((b) => {
              const pct = agingTotal > 0 ? Math.round((b.amount / agingTotal) * 100) : 0;
              return (
                <div
                  key={b.label}
                  className="grid grid-cols-[76px_1fr_76px] items-center gap-2 text-[12px]"
                >
                  <span className="font-medium text-[#425B57]">{b.label}</span>
                  <div className="h-2 rounded-full bg-[#E4EEEA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F43F5E]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-right font-semibold text-[#0C2522] tabular-nums">
                    {formatMoney(b.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. 4/8 Operational Split: Recent Residents + Building Portfolio Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Recent Residents & KYC */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15.5px] font-bold font-display text-[#0C2522]">Recent Residents &amp; KYC</h2>
            {canViewTenants && (
              <Link
                to="/tenants"
                className="text-[12px] font-semibold text-[#3E8E7E] hover:text-[#123B36] hover:underline"
              >
                View All →
              </Link>
            )}
          </div>

          {recentTenants.length === 0 ? (
            <p className="text-[12.5px] text-[#55706C] text-center py-8 my-auto">
              No residents registered yet.
            </p>
          ) : (
            <div className="space-y-2.5">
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
                    className="rounded-xl bg-[#F7FAF8] border border-transparent hover:bg-[#E4EEEA]/55 hover:border-[#A9CDB8]/70 p-3 flex items-center justify-between gap-2.5 transition-all"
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
                        <div className="text-[12.5px] font-bold text-[#0C2522] truncate">
                          {t.full_name}
                        </div>
                        <div className="text-[11px] text-[#55706C] truncate">
                          <span className="font-mono text-[#3E8E7E] font-medium">
                            {formatEntityId('tenant', t.id)}
                          </span>
                          {t.unit_no ? ` · Unit ${t.unit_no}` : ''}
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

        {/* Right: Building Portfolio Overview Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4EEEA] flex items-center justify-between">
            <h2 className="text-[15.5px] font-bold font-display text-[#0C2522] flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#3E8E7E]" />
              Building Portfolio Overview
            </h2>
            {canViewBuildings && (
              <Link
                to="/buildings"
                className="text-[12px] font-semibold text-[#3E8E7E] hover:text-[#123B36] hover:underline"
              >
                Manage →
              </Link>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F2F7F5] border-b border-[#D8E5DF] text-[11px] font-bold uppercase tracking-[0.06em] text-[#425B57]">
                  <th className="px-5 py-3">Building</th>
                  <th className="px-4 py-3 text-right">Units</th>
                  <th className="px-4 py-3 text-right">Occupied</th>
                  <th className="px-4 py-3 text-center">Ratio</th>
                  <th className="px-4 py-3 text-right">Rent Roll</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EEEA]">
                {buildings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[#55706C]">
                      No buildings available for your role yet.
                    </td>
                  </tr>
                ) : (
                  buildings.slice(0, 6).map((b) => {
                    const tot = Number(b.total_units) || 0;
                    const occ = Number(b.occupied_units) || 0;
                    const ratio = tot > 0 ? Math.round((occ / tot) * 100) : 0;
                    const roll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
                    return (
                      <tr key={b.id} className="odd:bg-white even:bg-[#F7FAF8]/60 hover:bg-[#E4EEEA]/45 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="font-bold text-[#0C2522]">{b.name}</div>
                          <div className="text-[11px] font-mono text-[#3E8E7E]">
                            {formatEntityId('building', b.id)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#425B57]">
                          {tot}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums font-medium text-[#0C2522]">
                          {occ}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md bg-[#E4EEEA] border border-[#A9CDB8]/60 text-[#123B36] px-2 py-0.5 text-[11px] font-bold tabular-nums">
                            {ratio}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[#0C2522] tabular-nums whitespace-nowrap">
                          {formatMoney(roll)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <Link
                            to={`/buildings/${b.id}`}
                            className="text-[12px] font-semibold text-[#3E8E7E] hover:text-[#123B36] hover:underline"
                          >
                            Details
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
      </section>
    </div>
  );
}
