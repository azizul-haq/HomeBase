import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/utils';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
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
  TrendingDown,
  Wrench,
  Building2,
  Wallet,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

function formatMonthLabel(ym) {
  if (!ym || typeof ym !== 'string') return ym || '';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function formatCompactMoney(val) {
  const num = Number(val) || 0;
  if (num === 0) return '৳0';
  if (Math.abs(num) >= 10000000) {
    return `৳${(num / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (Math.abs(num) >= 100000) {
    return `৳${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (Math.abs(num) >= 1000) {
    return `৳${(num / 1000).toFixed(0)}k`;
  }
  return `৳${num}`;
}

function formatLoadedTime(date) {
  if (!date) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-[#E5EAEB] rounded-lg shadow-md px-3 py-2 text-[11px]">
      <div className="font-semibold text-[#0F172A] mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[#475569]">
            <span
              className="h-2 w-2 rounded-xs inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-[#0F172A] tabular-nums">
            {formatMoney(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function PercentTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  return (
    <div className="bg-white border border-[#E5EAEB] rounded-lg shadow-md px-3 py-2 text-[11px]">
      <div className="font-semibold text-[#0F172A] mb-1">{label}</div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-[#475569]">Occupancy</span>
        <span className="font-semibold text-[#0F766E] tabular-nums">
          {point?.occupancy_rate ?? 0}%
        </span>
      </div>
      {point && (
        <div className="text-[10px] text-[#64748B] mt-0.5 tabular-nums">
          {point.occupied_units ?? 0} / {point.total_units ?? 0} units occupied
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const canViewReports = user?.role === 'OWNER' || hasPermission('report.view');
  const canViewDues = canViewReports || hasPermission('invoice.manage');
  const canViewAgreements = canViewReports || hasPermission('agreement.manage') || hasPermission('invoice.manage');
  const canViewMaintenance = user?.role === 'OWNER' || hasPermission('maintenance.manage');
  const canViewTenants =
    user?.role === 'OWNER' ||
    hasPermission('tenant.manage') ||
    hasPermission('agreement.manage') ||
    hasPermission('payment.collect');

  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [duesSummary, setDuesSummary] = useState(null);
  const [expiringCount, setExpiringCount] = useState(0);
  const [workOrderStats, setWorkOrderStats] = useState({
    open: 0,
    emergency: 0,
    inProgress: 0,
  });
  const [pendingKycCount, setPendingKycCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedAt, setLoadedAt] = useState(() => new Date());

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [sumRes, chartRes, duesRes, expRes, maintRes, tenantsRes] =
        await Promise.allSettled([
          canViewReports ? api.get('/dashboard/summary') : Promise.resolve(null),
          canViewReports ? api.get('/dashboard/charts') : Promise.resolve(null),
          canViewDues ? api.get('/invoices/dues') : Promise.resolve(null),
          canViewAgreements ? api.get('/agreements?expiring_within=60&limit=100') : Promise.resolve(null),
          canViewMaintenance ? api.get('/maintenance?limit=100') : Promise.resolve(null),
          canViewTenants ? api.get('/tenants?limit=100') : Promise.resolve(null),
        ]);

      if (sumRes.status === 'fulfilled' && sumRes.value) {
        setSummary(sumRes.value?.data || null);
      }
      if (chartRes.status === 'fulfilled' && chartRes.value) {
        setCharts(chartRes.value?.data || null);
      }
      if (duesRes.status === 'fulfilled' && duesRes.value) {
        setDuesSummary(duesRes.value?.data?.summary || null);
      }
      if (expRes.status === 'fulfilled' && expRes.value) {
        const list = expRes.value?.data?.data || expRes.value?.data || [];
        setExpiringCount(Array.isArray(list) ? list.length : 0);
      }
      if (maintRes.status === 'fulfilled' && maintRes.value) {
        const list = maintRes.value?.data?.data || maintRes.value?.data || [];
        const rows = Array.isArray(list) ? list : [];
        const openRows = rows.filter(
          (r) => !['RESOLVED', 'COMPLETED', 'CANCELLED', 'CLOSED'].includes(String(r.status || '').toUpperCase())
        );
        const emergency = openRows.filter(
          (r) => String(r.priority || '').toUpperCase() === 'EMERGENCY'
        ).length;
        const inProgress = openRows.filter(
          (r) => String(r.status || '').toUpperCase() === 'IN_PROGRESS'
        ).length;
        setWorkOrderStats({
          open: openRows.length,
          emergency,
          inProgress,
        });
      }
      if (tenantsRes.status === 'fulfilled' && tenantsRes.value) {
        const list = tenantsRes.value?.data?.data || tenantsRes.value?.data || [];
        const rows = Array.isArray(list) ? list : [];
        const pending = rows.filter(
          (t) =>
            String(t.status || '').toUpperCase() === 'PENDING' ||
            String(t.kyc_status || '').toUpperCase() === 'PENDING'
        ).length;
        setPendingKycCount(pending);
      }

      setLoadedAt(new Date());
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canViewReports, canViewDues, canViewAgreements, canViewMaintenance, canViewTenants]);

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const portfolio = summary?.portfolio || {};
  const financials = summary?.financials || {};

  const totalBuildings = Number(portfolio.total_buildings || 0);
  const totalUnits = Number(portfolio.total_units || 0);
  const occupiedUnits = Number(portfolio.occupied_units || 0);
  const vacantUnits = Number(portfolio.vacant_units || 0);
  const occupancyRate = Number(portfolio.occupancy_rate || 0);
  const activeTenants = Number(portfolio.active_tenants || 0);
  const monthlyVacantLoss = Number(portfolio.monthly_vacant_loss || 0);

  const monthBilled = Number(financials.current_month_billed || 0);
  const monthCollected = Number(financials.current_month_collected || 0);
  const collectionRate = Number(financials.collection_rate || 0);
  const totalDues = Number(financials.total_outstanding_dues || 0);
  const monthExpenses = Number(financials.current_month_expenses || 0);
  const noi = Number(financials.net_operating_income || 0);

  const revenueTrendData = (charts?.revenue_trend || []).map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
    billed: Number(item.billed || 0),
    collected: Number(item.collected || 0),
    expenses: Number(item.expenses || 0),
  }));

  const occupancyByBuilding = (charts?.occupancy_by_building || []).map((b) => ({
    ...b,
    occupancy_rate: Number(b.occupancy_rate || 0),
  }));

  const agingBuckets = [
    { label: '1-30 days', amount: Number(duesSummary?.bucket_1_30 || 0) },
    { label: '31-60 days', amount: Number(duesSummary?.bucket_31_60 || 0) },
    { label: '61-90 days', amount: Number(duesSummary?.bucket_61_90 || 0) },
    { label: 'Over 90 days', amount: Number(duesSummary?.bucket_90_plus || 0) },
  ];
  const agingTotal = agingBuckets.reduce((sum, b) => sum + b.amount, 0);

  const hasRevenueData = revenueTrendData.some((d) => d.billed > 0 || d.collected > 0);
  const hasCashflowData = revenueTrendData.some((d) => d.collected > 0 || d.expenses > 0);
  const hasOccupancyData = occupancyByBuilding.some(
    (b) => b.occupancy_rate > 0 || Number(b.total_units || 0) > 0
  );

  return (
    <div className="space-y-4">
      {/* New Owner Getting Started Checklist */}
      {!loading && canViewReports && totalBuildings === 0 && (
        <section className="bg-white rounded-[11px] border border-[#E5EAEB] border-l-4 border-l-[#147A6E] p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Welcome to HomeBase — Getting Started Checklist
            </h2>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Set up your first property in four quick steps to start tracking leases, meters, and monthly rent.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '1', title: 'Add your first building', desc: 'Register name, address & floors', to: '/buildings' },
              { step: '2', title: 'Generate units', desc: 'Bulk-create flats & base rent', to: '/units' },
              { step: '3', title: 'Register or invite a tenant', desc: 'Capture NID & contact details', to: '/tenants' },
              { step: '4', title: 'Move-In & monthly billing', desc: 'Create lease & generate bills', to: '/move-in' },
            ].map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="group rounded-[10px] border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2]/50 hover:border-[#147A6E]/40 p-3.5 transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-[#147A6E] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <div className="text-[12.5px] font-bold text-[#0F172A] leading-snug">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">{item.desc}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] group-hover:underline self-end">
                  Open <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Row 1: Dark Teal Hero Strip */}
      <section className="bg-[#122E2E] rounded-[11px] p-4 text-white">
        <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#234949]">
          <div className="px-3 py-1.5 lg:first:pl-1">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#84A7A7]">
              OCCUPANCY TODAY
            </div>
            <div className="mt-1 text-[20px] sm:text-[22px] font-bold text-white tabular-nums leading-tight">
              {loading ? '—' : `${occupancyRate}%`}
            </div>
          </div>

          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#84A7A7]">
              BILLED THIS MONTH
            </div>
            <div className="mt-1 text-[20px] sm:text-[22px] font-bold text-white tabular-nums leading-tight">
              {loading ? '—' : formatMoney(monthBilled)}
            </div>
          </div>

          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#84A7A7]">
              COLLECTION RATE
            </div>
            <div className="mt-1 text-[20px] sm:text-[22px] font-bold text-white tabular-nums leading-tight">
              {loading ? '—' : `${collectionRate}%`}
            </div>
          </div>

          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#84A7A7]">
              OUTSTANDING DUES
            </div>
            <div className="mt-1 text-[20px] sm:text-[22px] font-bold text-white tabular-nums leading-tight">
              {loading ? '—' : formatMoney(totalDues)}
            </div>
          </div>

          <div className="px-3 py-1.5 col-span-2 lg:col-span-1">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#84A7A7]">
              NET OPERATING INCOME
            </div>
            <div className="mt-1 text-[20px] sm:text-[22px] font-bold text-white tabular-nums leading-tight">
              {loading ? '—' : formatMoney(noi)}
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Left-Bordered KPI Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 space-y-2.5"
            >
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <KpiCard
            label="UNITS OCCUPIED"
            value={`${occupiedUnits} / ${totalUnits}`}
            subtitle={`${vacantUnits} vacant across ${totalBuildings} buildings`}
            icon={Home}
            accent="emerald"
          />
          <KpiCard
            label="ACTIVE TENANTS"
            value={activeTenants}
            subtitle="Verified residents in portfolio"
            icon={Users}
            accent="blue"
          />
          <KpiCard
            label="BILLED THIS MONTH"
            value={formatMoney(monthBilled)}
            subtitle="Rent, metered utilities & service charges"
            icon={Receipt}
            accent="indigo"
          />
          <KpiCard
            label="CASH COLLECTED"
            value={formatMoney(monthCollected)}
            subtitle={`${collectionRate}% collection rate this month`}
            icon={CheckCircle2}
            accent="teal"
          />

          <KpiCard
            label="OUTSTANDING DUES"
            value={formatMoney(totalDues)}
            subtitle={`${duesSummary?.total_invoices ?? 0} unpaid or partial invoices`}
            icon={AlertTriangle}
            accent="red"
          />
          <KpiCard
            label="LEASES ENDING IN 60 DAYS"
            value={canViewAgreements ? expiringCount : '—'}
            subtitle={canViewAgreements ? 'Agreements requiring renewal review' : 'Restricted by role'}
            icon={CalendarClock}
            accent="amber"
          />
          <KpiCard
            label="PENDING KYC APPROVALS"
            value={canViewTenants ? pendingKycCount : '—'}
            subtitle={canViewTenants ? 'Applicants awaiting NID verification' : 'Restricted by role'}
            icon={UserCheck}
            accent="orange"
          />
          <KpiCard
            label="VACANCY LOSS"
            value={formatMoney(monthlyVacantLoss)}
            subtitle={`Base rent of ${vacantUnits} vacant units / month`}
            icon={TrendingDown}
            accent="amber"
          />

          <KpiCard
            label="OPEN WORK ORDERS"
            value={canViewMaintenance ? workOrderStats.open : '—'}
            subtitle={
              canViewMaintenance
                ? `${workOrderStats.emergency} emergency · ${workOrderStats.inProgress} in progress`
                : 'Restricted by role'
            }
            icon={Wrench}
            accent="sky"
          />
          <KpiCard
            label="PORTFOLIO BUILDINGS"
            value={totalBuildings}
            subtitle={`${totalUnits} total rentable units managed`}
            icon={Building2}
            accent="cyan"
          />
          <KpiCard
            label="EXPENSES THIS MONTH"
            value={formatMoney(monthExpenses)}
            subtitle={`NOI this month ${formatMoney(noi)}`}
            icon={Wallet}
            accent="purple"
          />
          <KpiCard
            label="NET OPERATING INCOME"
            value={formatMoney(noi)}
            subtitle="Cash collected minus operating expenses"
            icon={ShieldCheck}
            accent="emerald"
          />
        </section>
      )}

      {/* Row 3: Primary Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Billed vs Collected */}
        <div className="lg:col-span-8 bg-white rounded-[10px] border border-[#E5EAEB] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-[14px] font-bold text-[#0F172A]">
                Billed vs collected
              </h2>
              <span className="text-[11px] text-[#64748B]">
                Charges per month and cash received, BDT (৳)
              </span>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <span className="text-[11px] text-[#64748B] tabular-nums">
                Loaded {formatLoadedTime(loadedAt)}
              </span>
              <button
                type="button"
                onClick={() => fetchDashboardData(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 text-[#64748B] ${refreshing ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#475569] mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0F766E] inline-block" />
              Billed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#4B9CD3] inline-block" />
              Collected
            </span>
          </div>

          <div className="h-[250px] w-full">
            {loading ? (
              <Skeleton className="h-full w-full rounded-lg" />
            ) : !hasRevenueData ? (
              <div className="h-full flex flex-col items-center justify-center rounded-lg bg-[#F8FAFB] border border-dashed border-[#E5EAEB] text-center px-4">
                <p className="text-[12.5px] font-semibold text-[#475569]">No billing data yet</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Generate monthly invoices to see billed vs collected trends here.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueTrendData}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid stroke="#EEF2F4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={formatCompactMoney}
                  />
                  <Tooltip content={<CurrencyTooltip />} cursor={{ fill: '#F8FAFB' }} />
                  <Bar
                    dataKey="billed"
                    name="Billed"
                    fill="#0F766E"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="collected"
                    name="Collected"
                    fill="#4B9CD3"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Delinquency Aging */}
        <div className="lg:col-span-4 bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col">
          <div className="flex items-baseline gap-2 mb-5">
            <h2 className="text-[14px] font-bold text-[#0F172A]">
              Delinquency aging
            </h2>
            <span className="text-[11px] text-[#64748B]">Past due by age, BDT</span>
          </div>

          {loading ? (
            <div className="space-y-4 my-auto">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-5 my-auto">
              {agingBuckets.map((bucket) => {
                const pct =
                  agingTotal > 0
                    ? Math.round((bucket.amount / agingTotal) * 100)
                    : 0;
                return (
                  <div
                    key={bucket.label}
                    className="grid grid-cols-[84px_1fr_76px] items-center gap-3"
                  >
                    <span className="text-[12px] text-[#475569] whitespace-nowrap">
                      {bucket.label}
                    </span>
                    <div className="h-3 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D63333] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-bold text-[#0F172A] text-right tabular-nums">
                      {formatMoney(bucket.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 4: Secondary Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Occupancy by Building */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5">
          <div className="flex items-baseline gap-2 mb-4">
            <h2 className="text-[14px] font-bold text-[#0F172A]">
              Occupancy by building
            </h2>
            <span className="text-[11px] text-[#64748B]">
              Occupied units by property, %
            </span>
          </div>

          <div className="h-[210px] w-full">
            {loading ? (
              <Skeleton className="h-full w-full rounded-lg" />
            ) : !hasOccupancyData ? (
              <div className="h-full flex flex-col items-center justify-center rounded-lg bg-[#F8FAFB] border border-dashed border-[#E5EAEB] text-center px-4">
                <p className="text-[12.5px] font-semibold text-[#475569]">No occupancy data yet</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Add buildings and units to visualize occupancy percentages.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={occupancyByBuilding}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="hbOccupancyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F766E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EEF2F4" vertical={false} />
                  <XAxis
                    dataKey="building_name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[25, 50, 75, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip content={<PercentTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="occupancy_rate"
                    stroke="#0F766E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#hbOccupancyFill)"
                    dot={{
                      r: 4,
                      fill: '#FFFFFF',
                      stroke: '#0F766E',
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5,
                      fill: '#0F766E',
                      stroke: '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Collections vs Operating Expenses */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5">
          <div className="flex items-baseline gap-2 mb-2">
            <h2 className="text-[14px] font-bold text-[#0F172A]">
              Collections vs operating expenses
            </h2>
            <span className="text-[11px] text-[#64748B]">
              Cash in vs cash out (BDT)
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#475569] mb-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0F766E] inline-block" />
              Collected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#4B9CD3] inline-block" />
              Expenses
            </span>
          </div>

          <div className="h-[188px] w-full">
            {loading ? (
              <Skeleton className="h-full w-full rounded-lg" />
            ) : !hasCashflowData ? (
              <div className="h-full flex flex-col items-center justify-center rounded-lg bg-[#F8FAFB] border border-dashed border-[#E5EAEB] text-center px-4">
                <p className="text-[12.5px] font-semibold text-[#475569]">No cashflow data yet</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Record payments and operating expenses to compare cash in vs out.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueTrendData}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  barGap={4}
                >
                  <CartesianGrid stroke="#EEF2F4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={formatCompactMoney}
                  />
                  <Tooltip content={<CurrencyTooltip />} cursor={{ fill: '#F8FAFB' }} />
                  <Bar
                    dataKey="collected"
                    name="Collected"
                    fill="#0F766E"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={22}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Expenses"
                    fill="#4B9CD3"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
