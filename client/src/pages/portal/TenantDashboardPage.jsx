import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatMoney, formatPaymentMethod } from '@/lib/utils';
import {
  Home,
  Receipt,
  DollarSign,
  AlertTriangle,
  Clock,
  Pin,
  CheckCircle2,
  Calendar,
  CreditCard,
  Building2,
  Phone,
  ShieldCheck,
  ArrowRight,
  Bell,
} from 'lucide-react';

export default function TenantDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/portal/dashboard');
      setData(res.data?.data || res.data || null);
    } catch (err) {
      console.error('Failed to load resident dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16 space-y-4">
        <Home className="h-12 w-12 text-muted-foreground mx-auto" />
        <h3 className="text-xl font-bold">Unable to Load Resident Portal</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          We could not load your resident profile. Please try refreshing or contact property management.
        </p>
      </div>
    );
  }

  const { tenant, lease, financials = {}, unpaid_invoices = [], recent_payments = [], notices = [] } = data;
  const hasDues = Number(financials?.total_outstanding_dues) > 0;
  const securityBalance = Number(financials?.security_balance || 0);
  const advanceBalance = Number(financials?.advance_balance || 0);
  const totalDepositHeld = securityBalance + advanceBalance;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-bold text-[#0F172A]">
            Welcome, {tenant?.full_name || 'Resident'}
          </h2>
          <p className="text-[#64748B] text-[12px] mt-0.5">
            {lease ? (
              <>
                Resident of Unit {lease.unit_no} · {lease.building_name}
              </>
            ) : (
              'No active lease contract linked'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
          >
            <Link to="/portal/invoices">
              <CreditCard className="h-4 w-4" /> View & Pay Invoices
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 border-[#E5EAEB] text-[#334155]"
          >
            <Link to="/portal/service-desk">Request Service</Link>
          </Button>
        </div>
      </div>

      {/* Top Resident KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard
          label="OUTSTANDING DUES"
          value={formatMoney(financials?.total_outstanding_dues || 0)}
          subtitle={hasDues ? `${unpaid_invoices.length} invoice(s) pending` : 'All dues cleared'}
          icon={AlertTriangle}
          accent={hasDues ? 'red' : 'emerald'}
        />
        <KpiCard
          label="MONTHLY RENT"
          value={formatMoney(lease?.monthly_rent || 0)}
          subtitle={lease ? `Due day ${lease.due_day || 5} of month` : 'No active lease'}
          icon={Receipt}
          accent="teal"
        />
        <KpiCard
          label="ADVANCE / DEPOSIT"
          value={formatMoney(totalDepositHeld)}
          subtitle={`Security ${formatMoney(securityBalance)} · Advance ${formatMoney(advanceBalance)}`}
          icon={ShieldCheck}
          accent="blue"
        />
      </div>

      {/* No Lease Alert Banner */}
      {!lease && (
        <Card className="border-amber-500/30 bg-amber-500/10">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                No Active Lease Contract
              </h4>
              <p className="text-xs text-muted-foreground">
                Your resident account is active, but you are not currently linked to an active lease contract. Please contact property management.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Outstanding Dues Banner */}
      {hasDues ? (
        <Card className="border-destructive/40 bg-destructive/10 shadow-sm">
          <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-destructive uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> Total Outstanding Balance Due
              </span>
              <h3 className="text-3xl font-extrabold font-mono text-destructive">
                {formatMoney(financials.total_outstanding_dues)}
              </h3>
              <p className="text-xs text-muted-foreground">
                You have {financials.unpaid_invoices_count} pending invoice(s). Pay on time to avoid late fees.
              </p>
            </div>
            <Button asChild className="bg-destructive hover:bg-destructive/90 text-white font-semibold gap-1.5 shadow">
              <Link to="/portal/invoices">
                <CreditCard className="h-4 w-4" /> Pay Now Online
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-emerald-500/30 bg-emerald-500/10">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                All Invoices Settled
              </h4>
              <p className="text-xs text-muted-foreground">
                Your account has zero outstanding dues. Thank you for prompt payments!
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grid: 3 Main Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: Lease Overview */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Home className="h-4 w-4 text-primary" /> Active Lease Terms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {lease ? (
              <>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Unit & Complex</span>
                  <span className="font-semibold text-foreground">Unit {lease.unit_no}, {lease.building_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Monthly Rent</span>
                  <span className="font-bold text-foreground font-mono">{formatMoney(lease.monthly_rent)}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Payment Due Day</span>
                  <span>Day {lease.due_day} of month</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Contract Period</span>
                  <span>{formatDate(lease.start_date)} &rarr; {formatDate(lease.end_date)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Days Remaining</span>
                  <span className="font-medium text-amber-600">{lease.days_until_expiry} days</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-center py-6">
                No active lease terms linked to this resident account.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Card 2: Deposit Ledger */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Security & Advance Deposits
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="p-3 bg-muted/40 rounded-lg space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Security Deposit</span>
              <p className="text-lg font-bold font-mono text-emerald-600">
                {formatMoney(financials.security_balance)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Refundable at end of lease subject to terms
              </p>
            </div>

            <div className="p-3 bg-muted/40 rounded-lg space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Advance Rent Balance</span>
              <p className="text-lg font-bold font-mono text-primary">
                {formatMoney(financials.advance_balance)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Auto-adjusted against monthly billing
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Notice Board */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" /> Building Notice Board
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {notices.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center">No announcements at this time.</p>
            ) : (
              notices.map((n) => (
                <div key={n.id} className="p-2.5 rounded-lg border bg-card/60 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs flex items-center gap-1 text-foreground">
                      {n.is_pinned && <Pin className="h-3 w-3 text-primary flex-shrink-0" />}
                      {n.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {formatDate(n.publish_on)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{n.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Payments Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" /> Recent Payment Receipts
            </CardTitle>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1">
              <Link to="/portal/invoices">
                View All <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {recent_payments.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">No payment history recorded.</p>
          ) : (
            <div className="divide-y text-xs">
              {recent_payments.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground flex items-center gap-2">
                      <span>Receipt #{p.receipt_no}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {formatPaymentMethod(p.method)}
                      </Badge>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Paid on {formatDate(p.paid_on)} &bull; Invoice: {p.invoice_no}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-sm text-emerald-600">
                    +{formatMoney(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
