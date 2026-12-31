import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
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
    <div className="bg-white border border-[#DCE5E1] rounded-lg shadow-[0_8px_20px_-6px_rgba(18,59,54,0.16)] px-3 py-2 text-[12px]">
      <div className="font-semibold text-[#0C2522] mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[#425B57]">
            <span
              className="h-2 w-2 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-[#0C2522] tabular-nums">
            {formatMoney(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

const AVATAR_TONES = [
  'bg-[#E4EEEA] text-[#123B36]',
  'bg-[#EFF6FF] text-[#1D4ED8]',
  'bg-[#F0FDF4] text-[#15803D]',
  'bg-amber-50 text-amber-800',
  'bg-slate-100 text-slate-700',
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
    canViewTenants && {
      key: 'kyc',
      count: pendingKycCount,
      label: 'Pending NID checks',
      to: '/tenants?nid_verified=false',
      badge: pendingKycCount > 0 ? 'bg-sky-50 text-sky-800 border-sky-200/80' : 'bg-[#F2F7F5] text-[#55706C] border-[#DCE5E1]',
    },
    canViewDues && {
      key: 'dues',
      count: unpaidCount,
      label: 'Unpaid bills',
      to: '/billing/dues',
      badge: unpaidCount > 0 ? 'bg-amber-50 text-amber-800 border-amber-200/80' : 'bg-[#F2F7F5] text-[#55706C] border-[#DCE5E1]',
    },
    canViewMaintenance && {
      key: 'mnt',
      count: workOrderStats.open,
      label: 'Open repair requests',
      to: '/operations/maintenance',
      badge: workOrderStats.open > 0 ? 'bg-rose-50 text-rose-700 border-rose-200/80' : 'bg-[#F2F7F5] text-[#55706C] border-[#DCE5E1]',
    },
    canViewAgreements && {
      key: 'exp',
      count: expiringCount,
      label: 'Leases ending in 60 days',
      to: '/agreements',
      badge: expiringCount > 0 ? 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]' : 'bg-[#F2F7F5] text-[#55706C] border-[#DCE5E1]',
    },
  ].filter(Boolean);

  const headerActions = [
    {
      label: 'Collect Rent',
      to: '/billing/payments',
      icon: CreditCard,
      perm: 'payment.collect',
      primary: true,
    },
    {
      label: 'Monthly Bills',
      to: '/billing/invoices',
      icon: Receipt,
      perm: 'invoice.manage',
    },
    {
      label: 'New Move-In',
      to: '/move-in',
      icon: UserPlus,
      perm: 'agreement.manage',
    },
  ].filter((a) => isOwner || hasPermission(a.perm));

  const buildingLabel = scopedBuilding
    ? scopedBuilding.name
    : `All ${totalBuildings} ${totalBuildings === 1 ? 'building' : 'buildings'}`;

  return (
    <div className="space-y-5">
      {/* Compact Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="font-semibold text-[#0C2522] font-display text-[15px]">
            {formatCurrentMonthYear()}
          </span>
          <span className="text-[#9DB2AA]">·</span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E4EEEA] border border-[#A9CDB8]/70 px-2 py-0.5 text-[12px] font-medium text-[#123B36]">
            <Building2 className="h-3.5 w-3.5 text-[#3E8E7E]" />
            {buildingLabel}
          </span>
          <span className="text-[12px] text-[#55706C] tabular-nums">
            Updated {formatLoadedTime(loadedAt)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F2F7F5] text-[12.5px] font-medium text-[#123B36] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#55706C] ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {headerActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className={
                  act.primary
                    ? 'inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#123B36] hover:bg-[#194D47] text-white text-[12.5px] font-medium whitespace-nowrap transition-colors'
                    : 'inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F2F7F5] text-[#123B36] text-[12.5px] font-medium whitespace-nowrap transition-colors'
                }
              >
                <Icon className={`h-3.5 w-3.5 ${act.primary ? 'text-[#A9CDB8]' : 'text-[#3E8E7E]'}`} />
                {act.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Getting Started Checklist (new owner with 0 buildings) */}
      {!loading && canViewReports && totalBuildings === 0 && (
        <section className="bg-white rounded-xl border border-[#DCE5E1] p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold font-display text-[#0C2522]">
              Set up your first building
            </h2>
            <p className="text-[12.5px] text-[#55706C] mt-0.5">
              Four short steps to start tracking flats, tenants, meter readings, and monthly rent.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '1', title: 'Add a building', desc: 'Name, address, and floor count', to: '/buildings' },
              { step: '2', title: 'Add flats', desc: 'Create flat numbers and base rent', to: '/units' },
              { step: '3', title: 'Add tenants', desc: 'Save phone number and NID details', to: '/tenants' },
              { step: '4', title: 'Start move-in', desc: 'Create lease and send monthly bills', to: '/move-in' },
            ].map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="group rounded-lg border border-[#DCE5E1] bg-[#F6F8F7] hover:bg-[#E4EEEA]/60 hover:border-[#A9CDB8] p-3.5 transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#123B36] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {item.step}
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold text-[#0C2522]">{item.title}</div>
                    <div className="text-[12px] text-[#55706C] mt-0.5">{item.desc}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#3E8E7E] group-hover:text-[#123B36] self-end">
                  Open <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Single Unified 4-Column KPI Row */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[112px] rounded-xl" />
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Occupied Flats */}
          <div className="bg-white rounded-xl border border-[#DCE5E1] px-4 py-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#55706C]">Occupied Flats</span>
              <span className="inline-flex items-center rounded-md bg-[#E4EEEA] px-1.5 py-0.5 text-[11px] font-semibold text-[#123B36] tabular-nums">
                {occupancyRate}%
              </span>
            </div>
            <div className="mt-2 text-[23px] font-bold font-display text-[#0C2522] tabular-nums tracking-[-0.02em] leading-tight">
              {occupiedUnits} <span className="text-[15px] font-medium text-[#55706C]">/ {totalUnits}</span>
            </div>
            <div className="mt-2.5 h-1 rounded-full bg-[#E4EEEA] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3E8E7E] transition-all"
                style={{ width: `${Math.min(100, Math.max(0, occupancyRate))}%` }}
              />
            </div>
            <p className="mt-1.5 text-[12px] text-[#55706C] tabular-nums">
              {vacantUnits} vacant · {totalBuildings} {totalBuildings === 1 ? 'building' : 'buildings'}
            </p>
          </div>

          {/* 2. Collected This Month */}
          <div className="bg-white rounded-xl border border-[#DCE5E1] px-4 py-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#55706C]">Collected This Month</span>
              <span className="inline-flex items-center rounded-md bg-[#E4EEEA] px-1.5 py-0.5 text-[11px] font-semibold text-[#123B36] tabular-nums">
                {collectionRate}%
              </span>
            </div>
            <div className="mt-2 text-[23px] font-bold font-display text-[#0C2522] tabular-nums tracking-[-0.02em] leading-tight">
              {formatMoney(monthCollected)}
            </div>
            <div className="mt-2.5 h-1 rounded-full bg-[#E4EEEA] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3E8E7E] transition-all"
                style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%` }}
              />
            </div>
            <p className="mt-1.5 text-[12px] text-[#55706C] tabular-nums">
              of {formatMoney(monthBilled)} billed this month
            </p>
          </div>

          {/* 3. Total Unpaid Dues */}
          <div className="bg-white rounded-xl border border-[#DCE5E1] px-4 py-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#55706C]">Total Unpaid Dues</span>
              {canViewDues && (
                <Link
                  to="/billing/dues"
                  className="text-[11.5px] font-medium text-[#3E8E7E] hover:text-[#123B36] hover:underline"
                >
                  View dues
                </Link>
              )}
            </div>
            <div
              className={`mt-2 text-[23px] font-bold font-display tabular-nums tracking-[-0.02em] leading-tight ${
                totalDues > 0 ? 'text-amber-700' : 'text-[#0C2522]'
              }`}
            >
              {formatMoney(totalDues)}
            </div>
            <p className="mt-3 text-[12px] text-[#55706C] tabular-nums">
              {unpaidCount} unpaid {unpaidCount === 1 ? 'bill' : 'bills'} across all months
            </p>
          </div>

          {/* 4. Net Balance (This Month) */}
          <div className="bg-white rounded-xl border border-[#DCE5E1] px-4 py-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#55706C]">Net Balance (This Month)</span>
              <span className="text-[11.5px] text-[#55706C] tabular-nums">
                {activeTenants} {activeTenants === 1 ? 'tenant' : 'tenants'}
              </span>
            </div>
            <div className="mt-2 text-[23px] font-bold font-display text-[#0C2522] tabular-nums tracking-[-0.02em] leading-tight">
              {formatMoney(noi)}
            </div>
            <p className="mt-3 text-[12px] text-[#55706C] tabular-nums">
              After {formatMoney(monthExpenses)} in expenses
            </p>
          </div>
        </section>
      )}

      {/* Above-the-Fold 8/4 Data Split: Monthly Rent Collection + Needs Attention */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Monthly Rent Collection Chart */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#DCE5E1] p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[15px] font-semibold font-display text-[#0C2522]">
                  Monthly Rent Collection
                </h2>
                <p className="text-[12px] text-[#55706C] mt-0.5">
                  Collected vs unpaid bills each month (BDT)
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-[#425B57]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#3E8E7E]" /> Collected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#F5B7B1]" /> Unpaid
                </span>
              </div>
            </div>

            <div className="h-[230px] w-full">
              {loading ? (
                <Skeleton className="h-full w-full rounded-lg" />
              ) : !hasChartData ? (
                <div className="h-full flex flex-col items-center justify-center rounded-lg bg-[#F6F8F7] border border-[#EDF2EF] text-center px-4">
                  <p className="text-[13px] font-medium text-[#123B36]">No billing history yet</p>
                  <p className="text-[12px] text-[#55706C] mt-0.5">
                    Once you create monthly bills, collections will show up here.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueTrendData}
                    margin={{ top: 8, right: 6, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#EDF2EF" vertical={false} />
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
                      radius={[0, 0, 4, 4]}
                      maxBarSize={38}
                    />
                    <Bar
                      dataKey="unpaid"
                      name="Unpaid"
                      stackId="rent"
                      fill="#F5B7B1"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 mt-4 border-t border-[#EDF2EF]">
            <div>
              <div className="text-[11.5px] text-[#55706C]">Total Collected</div>
              <div className="text-[17px] sm:text-[19px] font-bold font-display text-[#123B36] tabular-nums mt-0.5">
                {formatMoney(chartTotalCollected || monthCollected)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#55706C]">Billed This Month</div>
              <div className="text-[17px] sm:text-[19px] font-bold font-display text-[#0C2522] tabular-nums mt-0.5">
                {formatMoney(monthBilled)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#55706C]">Collection Rate</div>
              <div className="text-[17px] sm:text-[19px] font-bold font-display text-[#3E8E7E] tabular-nums mt-0.5">
                {collectionRate}%
              </div>
            </div>
          </div>
        </div>

        {/* Right: Needs Attention + Overdue by Age */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE5E1] p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[15px] font-semibold font-display text-[#0C2522] mb-2">
              Needs Attention
            </h2>
            <div className="divide-y divide-[#EDF2EF]">
              {attentionItems.map((item) => (
                <Link
                  key={item.key}
                  to={item.to}
                  className="py-2.5 flex items-center justify-between gap-3 group hover:bg-[#F6F8F7] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`min-w-[26px] h-6 px-1.5 rounded-md border text-[11.5px] font-semibold flex items-center justify-center tabular-nums shrink-0 ${item.badge}`}
                    >
                      {item.count}
                    </span>
                    <span className="text-[13px] text-[#0C2522] truncate">
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#8AA098] group-hover:text-[#123B36] shrink-0 transition-colors" />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EDF2EF] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold text-[#425B57]">
                Overdue by Age
              </h3>
              {agingTotal > 0 && (
                <span className="text-[11.5px] font-medium text-[#55706C] tabular-nums">
                  {formatMoney(agingTotal)}
                </span>
              )}
            </div>
            <div className="space-y-2">
              {agingBuckets.map((b) => {
                const pct = agingTotal > 0 ? Math.round((b.amount / agingTotal) * 100) : 0;
                return (
                  <div
                    key={b.label}
                    className="grid grid-cols-[72px_1fr_76px] items-center gap-2 text-[12px]"
                  >
                    <span className="text-[#55706C]">{b.label}</span>
                    <div className="h-1.5 rounded-full bg-[#EDF2EF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E06C75]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-right font-medium text-[#0C2522] tabular-nums">
                      {formatMoney(b.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Lower 8/4 Operational Split: Your Buildings + Recent Tenants */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Your Buildings Table */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#DCE5E1] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EDF2EF] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold font-display text-[#0C2522]">
              Your Buildings
            </h2>
            {canViewBuildings && (
              <Link
                to="/buildings"
                className="text-[12.5px] font-medium text-[#3E8E7E] hover:text-[#123B36] hover:underline"
              >
                Manage all
              </Link>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#F6F8F7] border-b border-[#EDF2EF] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#55706C]">
                  <th className="px-5 py-2.5">Building</th>
                  <th className="px-4 py-2.5 text-right">Flats</th>
                  <th className="px-4 py-2.5">Occupancy</th>
                  <th className="px-4 py-2.5 text-right">Monthly Rent</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {buildings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[13px] text-[#55706C]">
                      No buildings added yet.
                    </td>
                  </tr>
                ) : (
                  buildings.slice(0, 6).map((b) => {
                    const tot = Number(b.total_units) || 0;
                    const occ = Number(b.occupied_units) || 0;
                    const ratio = tot > 0 ? Math.round((occ / tot) * 100) : 0;
                    const roll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
                    return (
                      <tr key={b.id} className="hover:bg-[#F6F8F7] transition-colors">
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="font-semibold text-[#0C2522]">{b.name}</div>
                          <div className="text-[11.5px] font-mono text-[#55706C]">
                            {formatEntityId('building', b.id)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#425B57] whitespace-nowrap">
                          {occ} / {tot}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 min-w-[110px]">
                            <div className="w-16 h-1.5 rounded-full bg-[#E4EEEA] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#3E8E7E]"
                                style={{ width: `${ratio}%` }}
                              />
                            </div>
                            <span className="text-[12px] font-medium text-[#123B36] tabular-nums">
                              {ratio}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0C2522] tabular-nums whitespace-nowrap">
                          {formatMoney(roll)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/buildings/${b.id}`}
                            className="text-[12.5px] font-medium text-[#3E8E7E] hover:text-[#123B36] hover:underline"
                          >
                            View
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
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE5E1] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[15px] font-semibold font-display text-[#0C2522]">
              Recent Tenants
            </h2>
            {canViewTenants && (
              <Link
                to="/tenants"
                className="text-[12.5px] font-medium text-[#3E8E7E] hover:text-[#123B36] hover:underline"
              >
                View all
              </Link>
            )}
          </div>

          {recentTenants.length === 0 ? (
            <p className="text-[13px] text-[#55706C] text-center py-8 my-auto">
              No tenants added yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2EF]">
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
                    className="py-2.5 -mx-2 px-2 rounded-lg hover:bg-[#F6F8F7] flex items-center justify-between gap-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {init}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#0C2522] truncate">
                          {t.full_name}
                        </div>
                        <div className="text-[11.5px] text-[#55706C] truncate">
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
