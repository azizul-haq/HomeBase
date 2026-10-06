import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Building2,
  Home,
  Users,
  Receipt,
  ArrowUpRight,
  AlertTriangle,
  RefreshCw,
  CreditCard,
  PlusCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Download,
  PieChart as PieIcon,
  BarChart3,
  Percent,
} from 'lucide-react';
import { formatDate, formatMoney } from '@/lib/utils';

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [expiringLeases, setExpiringLeases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [sumRes, chartRes, expRes] = await Promise.all([
          api.get('/dashboard/summary'),
          api.get('/dashboard/charts'),
          api.get('/agreements?expiring_within=30&limit=5'),
        ]);

        setSummary(sumRes.data || null);
        setCharts(chartRes.data || null);
        setExpiringLeases(expRes.data?.data || expRes.data || []);
      } catch (err) {
        console.error('Failed to fetch executive dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleDownloadCSV = async (endpoint, defaultFilename) => {
    try {
      toast.info('Generating CSV report export...');
      const res = await api.get(endpoint, { responseType: 'blob' });
      const blob = res instanceof Blob ? res : new Blob([res], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', defaultFilename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Report exported successfully');
    } catch (err) {
      console.error('Failed to export CSV report:', err);
      toast.error('Failed to export report');
    }
  };

  const portfolio = summary?.portfolio || {};
  const financials = summary?.financials || {};
  const revenueTrend = charts?.revenue_trend || [];
  const occupancyByBuilding = charts?.occupancy_by_building || [];
  const expenseBreakdown = charts?.expense_breakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Executive BI Dashboard</h2>
          <p className="text-muted-foreground text-sm">
            Property portfolio overview, real-time revenue collection, and operations cashflow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() =>
              handleDownloadCSV(
                '/reports/monthly-collection?format=csv',
                `monthly-collection-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> Collection CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() =>
              handleDownloadCSV(
                '/reports/due-report?format=csv',
                `due-report-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> Due Report CSV
          </Button>

          <Button asChild size="sm" className="gap-1.5 text-xs">
            <Link to="/move-in">
              <PlusCircle className="h-3.5 w-3.5" /> Move-In Wizard
            </Link>
          </Button>

          <Button asChild variant="secondary" size="sm" className="gap-1.5 text-xs">
            <Link to="/billing/payments">
              <CreditCard className="h-3.5 w-3.5" /> Collect Payment
            </Link>
          </Button>
        </div>
      </div>

      {/* AP-17: Lease Expiry Alert Banner */}
      {!loading && expiringLeases.length > 0 && (
        <Card className="border-amber-500/40 bg-amber-500/10 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <CardTitle className="text-base font-semibold text-amber-950 dark:text-amber-100">
                  Leases Expiring Soon ({expiringLeases.length} requiring review)
                </CardTitle>
              </div>
              <Button asChild variant="ghost" size="sm" className="h-8 text-xs text-amber-800 dark:text-amber-200 hover:text-amber-950 gap-1">
                <Link to="/agreements">
                  View All Agreements <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
            <CardDescription className="text-xs text-amber-800/80 dark:text-amber-300/80">
              The following lease contracts will expire within the next 30 days. Renew leases to apply annual increments.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="divide-y divide-amber-500/20 rounded-md border border-amber-500/20 bg-card/60">
              {expiringLeases.map((ag) => (
                <div key={ag.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 gap-2">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-xs text-foreground flex items-center gap-2">
                      <span>Unit {ag.unit_no} &bull; {ag.tenant_name}</span>
                      <Badge variant="outline" className="text-[10px] font-normal border-amber-500/30 text-amber-700 dark:text-amber-300">
                        {ag.building_name}
                      </Badge>
                    </p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-amber-600" />
                      Expires on {formatDate(ag.end_date)} &bull; {ag.days_until_expiry} days remaining &bull; Current Rent: {formatMoney(ag.monthly_rent)}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1 border-amber-500/40 hover:bg-amber-500/20 text-foreground">
                    <Link to={`/agreements/${ag.id}`}>
                      <RefreshCw className="h-3.5 w-3.5 text-primary" /> Review & Renew
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards: Row 1 - Financial Health */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Billed */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Current Month Billed
            </CardTitle>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Receipt className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading">
                  {formatMoney(financials.current_month_billed || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Total rental & utility invoicing</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Collected */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Cash Collected
            </CardTitle>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading text-emerald-600 dark:text-emerald-400">
                  {formatMoney(financials.current_month_collected || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{financials.collection_rate || 0}%</span> collection efficiency
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Overdue Dues */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Outstanding Dues
            </CardTitle>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-600 dark:bg-rose-500/20">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading text-rose-600 dark:text-rose-400">
                  {formatMoney(financials.total_outstanding_dues || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Across all unpaid invoices</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Net Operating Income */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Net Operating Income (NOI)
            </CardTitle>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20">
              <DollarSign className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading text-indigo-600 dark:text-indigo-400">
                  {formatMoney(financials.net_operating_income || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Expenses: {formatMoney(financials.current_month_expenses || 0)}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* KPI Cards: Row 2 - Portfolio Health */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Buildings & Units */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Portfolio Assets
            </CardTitle>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-500/20">
              <Building2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading">
                  {portfolio.total_buildings || 0} <span className="text-sm font-normal text-muted-foreground">Properties</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {portfolio.total_units || 0} total apartment units
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Occupancy Rate */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Occupancy Rate
            </CardTitle>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20">
              <Percent className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading text-emerald-600 dark:text-emerald-400">
                  {portfolio.occupancy_rate || 0}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {portfolio.occupied_units || 0} occupied &bull; {portfolio.vacant_units || 0} vacant
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Vacant Rent Loss */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Monthly Vacant Loss
            </CardTitle>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:bg-amber-500/20">
              <TrendingDown className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading text-amber-600 dark:text-amber-400">
                  {formatMoney(portfolio.monthly_vacant_loss || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Unrealized rental potential</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Active Tenants */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Active Tenants
            </CardTitle>
            <div className="p-2 rounded-lg bg-violet-500/10 text-violet-600 dark:bg-violet-500/20">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <>
                <div className="text-2xl font-bold tracking-tight font-heading">
                  {portfolio.active_tenants || 0} <span className="text-sm font-normal text-muted-foreground">Tenants</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">NID verified resident registry</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial & Expense Summary (Minimal & Clean) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Monthly Cashflow (2 Cols) */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" /> Monthly Cashflow Performance
                </CardTitle>
                <CardDescription className="text-xs">
                  Billed invoices, collected payments, and expenses over recent months.
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground">
                <Link to="/billing/invoices">View Invoices &rarr;</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : revenueTrend.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No financial records available yet.
              </div>
            ) : (
              <div className="space-y-3">
                {revenueTrend.slice(-5).reverse().map((item, idx) => {
                  const billed = Number(item.billed) || 0;
                  const collected = Number(item.collected) || 0;
                  const expenses = Number(item.expenses) || 0;
                  const collectionRate = billed > 0 ? Math.min(100, Math.round((collected / billed) * 100)) : 100;
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border bg-card/60 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-[120px]">
                        <span className="font-semibold text-foreground">{item.month}</span>
                        <Badge
                          variant={collectionRate >= 90 ? 'success' : collectionRate >= 70 ? 'warning' : 'destructive'}
                          className="text-[10px] py-0 px-1.5"
                        >
                          {collectionRate}% Collected
                        </Badge>
                      </div>

                      <div className="flex-1 max-w-xs hidden md:block">
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden flex">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all"
                            style={{ width: `${collectionRate}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block font-sans">Billed</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400">{formatMoney(billed)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block font-sans">Collected</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatMoney(collected)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase block font-sans">Expenses</span>
                          <span className="font-semibold text-rose-600 dark:text-rose-400">{formatMoney(expenses)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Operational Expense Breakdown (1 Col) */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <PieIcon className="h-4 w-4 text-primary" /> Expense Breakdown
                </CardTitle>
                <CardDescription className="text-xs">
                  Operational expenditure distribution.
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground">
                <Link to="/expenses">All &rarr;</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : expenseBreakdown.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No expense records recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {(() => {
                  const totalExp = expenseBreakdown.reduce((sum, e) => sum + Number(e.value), 0);
                  return expenseBreakdown.slice(0, 5).map((entry, idx) => {
                    const pct = totalExp > 0 ? Math.round((Number(entry.value) / totalExp) * 100) : 0;
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground truncate max-w-[140px]">{entry.name}</span>
                          <div className="flex items-center gap-2 font-mono">
                            <span className="text-muted-foreground text-[11px] font-sans">{pct}%</span>
                            <span className="font-semibold text-foreground">{formatMoney(entry.value)}</span>
                          </div>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Chart 3: Occupancy by Building */}
      {occupancyByBuilding.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-600" /> Building Occupancy & Capacity Utilization
            </CardTitle>
            <CardDescription className="text-xs">
              Occupied vs vacant unit distribution across each property complex.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {occupancyByBuilding.map((b, i) => (
                <div key={i} className="p-4 rounded-lg border bg-card/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm text-foreground">{b.building_name}</h4>
                    <Badge variant={b.occupancy_rate >= 80 ? 'success' : 'secondary'} className="text-[10px]">
                      {b.occupancy_rate}% Occupied
                    </Badge>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-emerald-600 h-full"
                      style={{ width: `${b.occupancy_rate}%` }}
                    />
                    <div
                      className="bg-amber-500/50 h-full"
                      style={{ width: `${100 - b.occupancy_rate}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground pt-1">
                    <span>{b.occupied_units} Occupied</span>
                    <span>{b.vacant_units} Vacant</span>
                    <span>{b.total_units} Total Units</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Operational Shortcuts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pb-12">
        <Card className="hover:border-primary/40 hover:shadow-md transition-all">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                <Receipt className="h-4 w-4" />
              </div>
              <span>Billing Engine</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Generate 1st-of-month invoices, record meter readings, and manage dues.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/billing/invoices">Invoices</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/billing/meter-readings">Meter Grid</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/billing/dues">Aging Dues</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40 hover:shadow-md transition-all">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20">
                <CreditCard className="h-4 w-4" />
              </div>
              <span>Payments & Ledger</span>
            </CardTitle>
            <CardDescription className="text-xs">
              FIFO multi-invoice dues allocation, advance rent adjustments, and voiding.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/billing/payments">Payments Log</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/billing/bill-types">Bill Catalog</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40 hover:shadow-md transition-all">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20">
                <Home className="h-4 w-4" />
              </div>
              <span>Property Registry</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Manage buildings, floors, apartment units, and vacant rent loss potential.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/buildings">Buildings</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/units">Units</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/tenants">Tenants</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40 hover:shadow-md transition-all">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-600 dark:bg-amber-500/20">
                <TrendingDown className="h-4 w-4" />
              </div>
              <span>Operations Hub</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Maintenance tickets, expense logs, building notices, and audit trail.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/operations">Maintenance</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/expenses">Expenses</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs h-8">
                <Link to="/activity-log">Audit Logs</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
