import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  formatDate,
  formatBillingMonth,
  formatMoney,
  formatEntityId,
  formatHumanLabel,
  formatPaymentMethod,
  getDocumentUrl,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Gauge,
  Home,
  Loader2,
  Phone,
  Pin,
  Receipt,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserCog,
  Wrench,
} from 'lucide-react';

const PROGRESS_STAGES = [
  { key: 'OPEN', label: 'Open' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

function getStageIndex(status) {
  const s = String(status || 'OPEN').toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 3;
  if (s === 'IN_PROGRESS') return 2;
  if (s === 'ASSIGNED') return 1;
  return 0;
}

function formatOrdinal(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return '5th';
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

function formatCompactMoney(val) {
  const num = Number(val) || 0;
  if (num === 0) return '৳0';
  if (Math.abs(num) >= 100000) return `৳${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (Math.abs(num) >= 1000) return `৳${(num / 1000).toFixed(0)}k`;
  return `৳${num}`;
}

function getInitials(name) {
  if (!name) return 'R';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getReceiptMethodLabel(payment) {
  if (!payment) return '—';
  const note = String(payment.note || '').toLowerCase();
  if (
    note.includes('debit / credit card') ||
    String(payment.reference_no || '').startsWith('CARD-')
  ) {
    return 'Card';
  }
  return formatPaymentMethod(payment.method);
}

function SpendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((s, entry) => s + Number(entry.value || 0), 0);
  return (
    <div className="rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 shadow-lg text-[12px] space-y-1">
      <div className="font-bold text-[#0F172A]">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#334155]">
            <span
              className="h-2.5 w-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-[#0F172A] tabular-nums">
            {formatMoney(entry.value)}
          </span>
        </div>
      ))}
      <div className="pt-1 border-t border-[#E2E8F0] flex items-center justify-between gap-4 font-bold text-[#0F172A]">
        <span>Total</span>
        <span className="tabular-nums">{formatMoney(total)}</span>
      </div>
    </div>
  );
}

function CompactStepper({ status }) {
  const upper = String(status || 'OPEN').toUpperCase();
  const activeIdx = getStageIndex(upper);
  return (
    <div className="flex items-center gap-1 w-full">
      {PROGRESS_STAGES.map((stage, idx) => {
        const done = idx <= activeIdx;
        const isCurrent = idx === activeIdx && upper !== 'RESOLVED' && upper !== 'CLOSED';
        return (
          <React.Fragment key={stage.key}>
            <span
              title={stage.label}
              className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
                done
                  ? isCurrent
                    ? 'bg-[#147A6E] text-white ring-2 ring-[#147A6E]/25'
                    : 'bg-[#10B981] text-white'
                  : 'bg-[#E2E8F0] text-[#334155]'
              }`}
            >
              {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
            </span>
            {idx < PROGRESS_STAGES.length - 1 && (
              <span
                className={`h-0.5 flex-1 rounded-full ${
                  idx < activeIdx ? 'bg-[#10B981]' : 'bg-[#E2E8F0]'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function TenantDashboardPage() {
  const { user } = useAuth();
  const outletContext = useOutletContext() || {};

  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [meterReadings, setMeterReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [billFilter, setBillFilter] = useState('ALL');
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [breakdownInvoice, setBreakdownInvoice] = useState(null);
  const [downloadingAgreement, setDownloadingAgreement] = useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [dashRes, invRes, maintRes, meterRes] = await Promise.allSettled([
        api.get('/portal/dashboard'),
        api.get('/portal/invoices'),
        api.get('/portal/maintenance'),
        api.get('/portal/meter-readings'),
      ]);

      if (dashRes.status === 'fulfilled') {
        setData(dashRes.value?.data || null);
        setAvatarFailed(false);
      } else {
        setLoadError(
          dashRes.reason?.message || 'Could not load your resident summary right now.'
        );
      }

      if (invRes.status === 'fulfilled') {
        const raw = invRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setInvoices(list);
      }
      if (maintRes.status === 'fulfilled') {
        const raw = maintRes.value?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setMaintenance(list);
      }
      if (meterRes.status === 'fulfilled') {
        const raw = meterRes.value?.data;
        setMeterReadings(Array.isArray(raw) ? raw : []);
      }

      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      setLoadError(err.message || 'Could not load your resident dashboard.');
    } finally {
      setLoading(false);
    }
  }, [outletContext.refreshPortalSummary]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDownloadAgreement = async () => {
    const leaseId = data?.lease?.id;
    if (!leaseId) {
      toast.info('No active lease agreement is linked to your account yet.');
      return;
    }
    let url = null;
    try {
      setDownloadingAgreement(true);
      const blob = await api.get(`/agreements/${leaseId}/pdf`, { responseType: 'blob' });
      const code = formatEntityId('agreement', leaseId);
      url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Agreement-${code}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Agreement PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Could not download Agreement PDF');
    } finally {
      setDownloadingAgreement(false);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const handleDownloadInvoicePdf = async (inv) => {
    let url = null;
    try {
      setDownloadingInvoiceId(inv.id);
      const blob = await api.get(`/invoices/${inv.id}/pdf`, { responseType: 'blob' });
      url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${inv.invoice_no || `INV-${inv.id}`}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Invoice PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Could not download Invoice PDF');
    } finally {
      setDownloadingInvoiceId(null);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const handleDownloadReceiptPdf = async (payment) => {
    if (!payment?.id) return;
    let url = null;
    try {
      setDownloadingReceiptId(payment.id);
      const blob = await api.get(`/payments/${payment.id}/receipt/pdf`, { responseType: 'blob' });
      url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${payment.receipt_no || `MR-${payment.id}`}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Receipt PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Could not download Receipt PDF');
    } finally {
      setDownloadingReceiptId(null);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const sortedInvoices = useMemo(() => {
    return [...invoices].sort(
      (a, b) => new Date(b.billing_month) - new Date(a.billing_month)
    );
  }, [invoices]);

  const unpaidInvoicesList = useMemo(() => {
    return sortedInvoices.filter(
      (i) => i.status !== 'CANCELLED' && Number(i.total) - Number(i.paid_amount) > 0
    );
  }, [sortedInvoices]);

  const visibleInvoices = useMemo(() => {
    const source = billFilter === 'UNPAID' ? unpaidInvoicesList : sortedInvoices;
    return source.slice(0, 6);
  }, [billFilter, sortedInvoices, unpaidInvoicesList]);

  const earliestUnpaid = useMemo(() => {
    if (data?.unpaid_invoices?.[0]) {
      const id = data.unpaid_invoices[0].id;
      return invoices.find((i) => i.id === id) || data.unpaid_invoices[0];
    }
    return [...unpaidInvoicesList].sort(
      (a, b) => new Date(a.due_date) - new Date(b.due_date)
    )[0] || null;
  }, [data?.unpaid_invoices, invoices, unpaidInvoicesList]);

  const computedDue = useMemo(() => {
    return unpaidInvoicesList.reduce(
      (sum, i) => sum + Math.max(0, (Number(i.total) || 0) - (Number(i.paid_amount) || 0)),
      0
    );
  }, [unpaidInvoicesList]);

  const activeTickets = useMemo(() => {
    return maintenance
      .filter((t) => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(String(t.status || '').toUpperCase()))
      .slice(0, 2);
  }, [maintenance]);

  const latestMeter = useMemo(() => {
    if (meterReadings.length === 0) return null;
    return [...meterReadings].sort(
      (a, b) => new Date(b.billing_month) - new Date(a.billing_month)
    )[0];
  }, [meterReadings]);

  const spendChartData = useMemo(() => {
    const monthlyRentFallback = Number(data?.lease?.monthly_rent || 0);
    return sortedInvoices
      .filter((i) => i.status !== 'CANCELLED')
      .slice(0, 6)
      .reverse()
      .map((inv) => {
        const total = Number(inv.total) || 0;
        let rent = 0;
        if (Array.isArray(inv.items) && inv.items.length > 0) {
          rent = inv.items
            .filter((item) => String(item.item_type || '').toUpperCase() === 'RENT')
            .reduce((s, item) => s + (Number(item.amount) || 0), 0);
        }
        if (rent <= 0 && monthlyRentFallback > 0) {
          rent = Math.min(total, monthlyRentFallback);
        }
        const utilities = Math.max(0, total - rent);
        const label = formatBillingMonth(inv.billing_month);
        return {
          month: label.split(' ')[0] || label,
          rent,
          utilities,
        };
      });
  }, [sortedInvoices, data?.lease?.monthly_rent]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-[88px] w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 space-y-5">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
          <div className="xl:col-span-4 space-y-5">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  const tenant = data?.tenant || {};
  const lease = data?.lease || null;
  const financials = data?.financials || {};
  const notices = Array.isArray(data?.notices) ? data.notices : [];
  const recentPayments = Array.isArray(data?.recent_payments)
    ? data.recent_payments.slice(0, 4)
    : [];

  const displayName = tenant.full_name || user?.name || 'Resident';
  const avatarUrl = tenant.photo_url || user?.photo_url || null;
  const showAvatarImg = Boolean(avatarUrl && !avatarFailed);
  const tenantId = tenant.id ? formatEntityId('tenant', tenant.id) : null;
  const agreementId = lease?.id ? formatEntityId('agreement', lease.id) : null;
  const unitId = lease?.unit_id ? formatEntityId('unit', lease.unit_id) : null;

  const securityBalance = Number(financials.security_balance || 0);
  const advanceBalance = Number(financials.advance_balance || 0);
  const totalDeposits = securityBalance + advanceBalance;
  const totalDue = Number(financials.total_outstanding_dues ?? computedDue);
  const nextDueDate = financials.next_due_date || earliestUnpaid?.due_date || null;
  const daysUntilExpiry =
    lease && lease.days_until_expiry !== undefined && lease.days_until_expiry !== null
      ? Number(lease.days_until_expiry)
      : null;

  const openRequestsCount =
    Number(data?.open_maintenance_count || 0) + Number(data?.open_complaints_count || 0);

  const daysToDue = nextDueDate
    ? Math.ceil(
        (new Date(nextDueDate) - new Date(new Date().toISOString().slice(0, 10))) / 86400000
      )
    : null;
  const isOverdue = totalDue > 0 && daysToDue !== null && daysToDue < 0;

  const payDeepLink = earliestUnpaid?.id
    ? `/portal/invoices?pay=${earliestUnpaid.id}`
    : '/portal/invoices';

  return (
    <div className="space-y-5">
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={loadDashboard}
            className="h-8 border-rose-300 bg-white text-rose-800 hover:bg-rose-100 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* 1. Compact Dark-Teal Welcome Strip */}
      <section className="rounded-2xl bg-[#122D2D] py-4 px-5 sm:px-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5 min-w-0">
          {showAvatarImg ? (
            <img
              src={getDocumentUrl(avatarUrl)}
              alt={displayName}
              onError={() => setAvatarFailed(true)}
              className="h-12 w-12 rounded-full object-cover border-2 border-[#17CF97]/50 shrink-0"
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-[#147A6E] text-white font-bold text-[15px] flex items-center justify-center shrink-0">
              {getInitials(displayName)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] sm:text-[21px] font-bold tracking-tight text-white truncate">
                Welcome back, {displayName}
              </h2>
              {lease && (
                <span className="inline-flex items-center rounded-full bg-[#17CF97]/15 text-[#17CF97] border border-[#17CF97]/30 px-2.5 py-0.5 text-[11px] font-semibold">
                  Active Lease
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-[#D1E5E4] mt-0.5 truncate">
              {lease
                ? `Flat ${lease.unit_no} · ${lease.building_name}${agreementId ? ` · ${agreementId}` : ''}${tenantId ? ` · ${tenantId}` : ''}`
                : `${tenantId ? `${tenantId} · ` : ''}No active lease assigned yet`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to={payDeepLink}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors"
          >
            <CreditCard className="h-4 w-4" />
            {totalDue > 0 ? 'Pay Rent' : 'View Bills'}
          </Link>
          <Link
            to="/portal/service-desk"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#183939] border border-[#2A5858] hover:bg-[#1E4747] text-white text-[13px] font-semibold transition-colors"
          >
            <Wrench className="h-4 w-4 text-[#FBBF24]" />
            Request Repair
          </Link>
        </div>
      </section>

      {/* 2. Smart Conditional Action Banner */}
      {totalDue > 0 && earliestUnpaid ? (
        <section
          className={`rounded-2xl border px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isOverdue
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              <AlertCircle className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold flex flex-wrap items-center gap-2">
                <span className="font-mono">{earliestUnpaid.invoice_no}</span>
                <span>·</span>
                <span className="tabular-nums">
                  {formatMoney(
                    earliestUnpaid.due_amount ??
                      Math.max(0, Number(earliestUnpaid.total) - Number(earliestUnpaid.paid_amount))
                  )}{' '}
                  {isOverdue ? 'overdue' : 'due'}
                </span>
              </div>
              <p className="text-[12px] font-medium mt-0.5">
                {nextDueDate ? (
                  <>
                    Due date: <strong>{formatDate(nextDueDate)}</strong>
                    {daysToDue !== null && (
                      <span>
                        {' '}
                        ({isOverdue ? `${Math.abs(daysToDue)} day(s) overdue` : `${daysToDue} day(s) left`})
                      </span>
                    )}
                  </>
                ) : (
                  'Balance pending — pay now via the online sandbox.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {Array.isArray(earliestUnpaid.items) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBreakdownInvoice(earliestUnpaid)}
                className="h-9 rounded-xl bg-white border-[#CBD5E1] text-[#0F172A] text-[12.5px] font-semibold gap-1.5"
              >
                <Eye className="h-3.5 w-3.5" /> Breakdown
              </Button>
            )}
            <Link
              to={payDeepLink}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12.5px] font-semibold transition-colors"
            >
              Pay Now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      ) : (
        lease &&
        daysUntilExpiry !== null &&
        daysUntilExpiry <= 60 && (
          <section className="rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-teal-900">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <CalendarClock className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-[13.5px] font-bold">
                  Your lease ends in {Math.max(0, daysUntilExpiry)} day(s)
                </div>
                <p className="text-[12px] font-medium">
                  Agreement {agreementId} expires on {formatDate(lease.end_date)}. Contact management to renew early.
                </p>
              </div>
            </div>
            <Link
              to="/portal/lease"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12.5px] font-semibold shrink-0"
            >
              View Lease <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )
      )}

      {/* 3. Consistent 4-Column KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="CURRENT DUE"
          value={formatMoney(totalDue)}
          subtitle={
            totalDue === 0
              ? 'All caught up'
              : nextDueDate
                ? `${isOverdue ? 'Overdue · ' : 'Due '}${formatDate(nextDueDate)}`
                : `${unpaidInvoicesList.length} unpaid bill(s)`
          }
          icon={CreditCard}
          accent={totalDue > 0 ? 'rose' : 'emerald'}
        />
        <KpiCard
          label="MONTHLY RENT"
          value={formatMoney(lease?.monthly_rent || 0)}
          subtitle={
            lease
              ? `Due ${formatOrdinal(lease.due_day || 5)}${Number(lease.service_charge) > 0 ? ` · +${formatMoney(lease.service_charge)} svc` : ''}`
              : 'No active lease'
          }
          icon={Home}
          accent="teal"
        />
        <KpiCard
          label="DEPOSITS HELD"
          value={formatMoney(totalDeposits)}
          subtitle={`Security ${formatMoney(securityBalance)} · Adv ${formatMoney(advanceBalance)}`}
          icon={ShieldCheck}
          accent="sky"
        />
        {lease && daysUntilExpiry !== null ? (
          <KpiCard
            label="LEASE REMAINING"
            value={`${Math.max(0, daysUntilExpiry)} days`}
            subtitle={`Ends ${formatDate(lease.end_date)}`}
            icon={Clock}
            accent={daysUntilExpiry <= 60 ? 'amber' : 'violet'}
          />
        ) : (
          <KpiCard
            label="OPEN REQUESTS"
            value={openRequestsCount}
            subtitle="Active repairs & complaints"
            icon={Wrench}
            accent="amber"
          />
        )}
      </div>

      {/* 4. Full-Width 12-Column Asymmetric Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="xl:col-span-8 space-y-5">
          {/* 4A. Recent Monthly Bills Table */}
          <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#059669]" />
                  Recent Monthly Bills
                </h2>
                <p className="text-[12px] text-[#475569] mt-0.5">
                  Itemized rent, service charge &amp; metered utilities
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-0.5 text-[11.5px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setBillFilter('ALL')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      billFilter === 'ALL'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    All ({sortedInvoices.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillFilter('UNPAID')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      billFilter === 'UNPAID'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    Unpaid ({unpaidInvoicesList.length})
                  </button>
                </div>
                <Link
                  to="/portal/invoices"
                  className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#147A6E] hover:underline whitespace-nowrap"
                >
                  View all <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#F7F9FA] border-b border-[#EEF2F6] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#334155]">
                    <th className="py-2.5 px-5">Invoice</th>
                    <th className="py-2.5 px-3">Month</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-right">Paid</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6]">
                  {visibleInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-5 text-center text-[13px] text-[#475569]">
                        {billFilter === 'UNPAID'
                          ? 'No unpaid bills — everything is settled.'
                          : 'No monthly invoices generated yet.'}
                      </td>
                    </tr>
                  ) : (
                    visibleInvoices.map((inv) => {
                      const tot = Number(inv.total) || 0;
                      const pd = Number(inv.paid_amount) || 0;
                      const due = Math.max(0, tot - pd);
                      const isUnpaid = due > 0 && inv.status !== 'CANCELLED';
                      return (
                        <tr key={inv.id} className="hover:bg-[#F8FAFB] transition-colors">
                          <td className="py-3 px-5 whitespace-nowrap">
                            <div className="font-mono text-[12px] font-bold text-[#0F766E]">
                              {inv.invoice_no || formatEntityId('invoice', inv.id)}
                            </div>
                            <div className="text-[11px] text-[#475569]">
                              Due {formatDate(inv.due_date)}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[#334155] font-medium whitespace-nowrap">
                            {formatBillingMonth(inv.billing_month)}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                            {formatMoney(tot)}
                          </td>
                          <td className="py-3 px-3 text-right font-medium text-[#059669] tabular-nums whitespace-nowrap">
                            {formatMoney(pd)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setBreakdownInvoice(inv)}
                                title="View Bill Breakdown"
                                className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F0F9FF] inline-flex items-center justify-center text-[#0284C7] transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadInvoicePdf(inv)}
                                disabled={downloadingInvoiceId === inv.id}
                                title="Download Invoice PDF"
                                className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#ECFDF5] inline-flex items-center justify-center text-[#059669] disabled:opacity-50 transition-colors"
                              >
                                {downloadingInvoiceId === inv.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#147A6E]" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {isUnpaid && (
                                <Link
                                  to={`/portal/invoices?pay=${inv.id}`}
                                  className="h-8 px-3 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[11.5px] font-semibold inline-flex items-center transition-colors"
                                >
                                  Pay
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Invoice Cards */}
            <div className="sm:hidden p-4 space-y-3">
              {visibleInvoices.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#475569]">
                  {billFilter === 'UNPAID'
                    ? 'No unpaid bills — everything is settled.'
                    : 'No monthly invoices generated yet.'}
                </p>
              ) : (
                visibleInvoices.map((inv) => {
                  const tot = Number(inv.total) || 0;
                  const pd = Number(inv.paid_amount) || 0;
                  const due = Math.max(0, tot - pd);
                  const isUnpaid = due > 0 && inv.status !== 'CANCELLED';
                  return (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-[#EEF2F6] bg-[#F7F9FA] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-[12.5px] font-bold text-[#0F766E]">
                            {inv.invoice_no || formatEntityId('invoice', inv.id)}
                          </div>
                          <div className="text-[11.5px] text-[#475569]">
                            {formatBillingMonth(inv.billing_month)} · Due {formatDate(inv.due_date)}
                          </div>
                        </div>
                        <StatusBadge status={inv.status} />
                      </div>
                      <div className="flex items-center justify-between text-[12.5px] pt-1 border-t border-[#E2E8F0]">
                        <span className="text-[#475569]">Total / Paid</span>
                        <span className="tabular-nums font-bold text-[#0F172A]">
                          {formatMoney(tot)}{' '}
                          <span className="text-[#059669] font-semibold">/ {formatMoney(pd)}</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setBreakdownInvoice(inv)}
                          className="flex-1 h-8 rounded-lg bg-white text-xs gap-1"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={downloadingInvoiceId === inv.id}
                          onClick={() => handleDownloadInvoicePdf(inv)}
                          className="flex-1 h-8 rounded-lg bg-white text-xs gap-1 text-[#059669]"
                        >
                          {downloadingInvoiceId === inv.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          PDF
                        </Button>
                        {isUnpaid && (
                          <Link
                            to={`/portal/invoices?pay=${inv.id}`}
                            className="flex-1 h-8 rounded-lg bg-[#147A6E] text-white text-xs font-semibold inline-flex items-center justify-center"
                          >
                            Pay
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* 4B. 6-Month Rent & Utility Spend Trend + Latest Meter Snapshot */}
          <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EEF2F6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#147A6E]" />
                  6-Month Rent &amp; Utility Trend
                </h2>
                <p className="text-[12px] text-[#475569] mt-0.5">
                  See how base rent compares against service charges and metered utilities
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] font-medium text-[#334155]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#147A6E]" /> Base Rent
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#17CF97]" /> Utilities &amp; Svc
                </span>
              </div>
            </div>

            <div className="p-5">
              {spendChartData.length === 0 ? (
                <div className="rounded-xl bg-[#F4F7FA] py-12 text-center text-[13px] text-[#475569]">
                  Your monthly spending breakdown will appear once invoices are generated.
                </div>
              ) : (
                <div className="h-[230px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={spendChartData}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={formatCompactMoney}
                        tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                      />
                      <Tooltip content={<SpendTooltip />} cursor={{ fill: '#F1F5F9' }} />
                      <Bar
                        dataKey="rent"
                        name="Base Rent"
                        stackId="a"
                        fill="#147A6E"
                        maxBarSize={44}
                        radius={[0, 0, 4, 4]}
                      />
                      <Bar
                        dataKey="utilities"
                        name="Utilities & Service"
                        stackId="a"
                        fill="#17CF97"
                        maxBarSize={44}
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Latest Meter Snapshot Footer Strip */}
            <div className="px-5 py-3.5 bg-[#F7F9FA] border-t border-[#EEF2F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12.5px]">
              {latestMeter ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#334155]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                    <Gauge className="h-4 w-4 text-[#D97706]" />
                    Latest Meter ({formatBillingMonth(latestMeter.billing_month)}):
                  </span>
                  <span>{latestMeter.utility_name}</span>
                  <span className="font-mono text-[#0F172A] tabular-nums">
                    {Number(latestMeter.previous_reading || 0).toFixed(0)} →{' '}
                    {Number(latestMeter.current_reading || 0).toFixed(0)}
                  </span>
                  <span className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-bold text-teal-800 tabular-nums">
                    {Number(latestMeter.units_consumed || 0).toFixed(0)} units ·{' '}
                    {formatMoney(latestMeter.calculated_cost)}
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#475569]">
                  <Gauge className="h-4 w-4 text-[#475569]" />
                  No meter readings recorded for your flat yet.
                </span>
              )}
              <Link
                to="/portal/lease"
                className="inline-flex items-center gap-0.5 font-semibold text-[#147A6E] hover:underline shrink-0"
              >
                Meter history <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (4 cols) */}
        <div className="xl:col-span-4 space-y-5">
          {/* 4C. Active Maintenance Live Tracker */}
          <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EEF2F6] flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#D97706]" />
                Active Repairs
              </h2>
              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold tabular-nums">
                {activeTickets.length}
              </span>
            </div>

            {activeTickets.length === 0 ? (
              <div className="p-5 text-center space-y-2.5">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                <div>
                  <p className="text-[13px] font-bold text-[#0F172A]">No open repair requests</p>
                  <p className="text-[12px] text-[#475569]">Need a technician? Submit a ticket anytime.</p>
                </div>
                <Link
                  to="/portal/service-desk"
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold"
                >
                  Request Repair
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF2F6]">
                {activeTickets.map((t) => (
                  <div key={t.id} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      {t.photo_url ? (
                        <img
                          src={getDocumentUrl(t.photo_url)}
                          alt={t.title}
                          className="h-11 w-11 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                          <Wrench className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#0F766E]">
                            {formatEntityId('maintenance', t.id)}
                          </span>
                          <StatusBadge status={t.status} label={formatHumanLabel(t.status)} />
                        </div>
                        <p className="text-[13px] font-bold text-[#0F172A] mt-0.5 line-clamp-1">
                          {t.title}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#F7F9FA] border border-[#EEF2F6] px-3 py-2 space-y-1.5">
                      <CompactStepper status={t.status} />
                      <div className="flex justify-between text-[10px] font-semibold text-[#475569]">
                        <span>Open</span>
                        <span>Assigned</span>
                        <span>Progress</span>
                        <span>Done</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      {t.mechanic_name ? (
                        <span className="inline-flex items-center gap-1.5 text-[#334155] font-medium truncate">
                          <UserCheck className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
                          {t.mechanic_name}
                        </span>
                      ) : (
                        <span className="text-[#475569] italic">Awaiting assignment</span>
                      )}
                      {t.mechanic_phone && (
                        <a
                          href={`tel:${t.mechanic_phone}`}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Phone className="h-3 w-3" /> Call
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                <Link
                  to="/portal/service-desk"
                  className="flex items-center justify-center gap-1 py-2.5 text-[12px] font-semibold text-[#147A6E] hover:bg-[#F7F9FA] transition-colors"
                >
                  Open Service Desk <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>

          {/* 4D. Recent Payment Receipts */}
          <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EEF2F6] flex items-center justify-between">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                Recent Receipts
              </h2>
              <Link
                to="/portal/invoices"
                className="text-[12px] font-semibold text-[#147A6E] hover:underline"
              >
                All
              </Link>
            </div>

            {recentPayments.length === 0 ? (
              <p className="px-5 py-7 text-center text-[12.5px] text-[#475569]">
                Payment receipts will appear here after you pay a bill.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2F6]">
                {recentPayments.map((p) => (
                  <div
                    key={p.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFB] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Receipt className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-[12px] font-bold text-[#0F172A] truncate">
                          {p.receipt_no || formatEntityId('payment', p.id)}
                        </div>
                        <div className="text-[11px] text-[#475569] truncate">
                          {formatDate(p.paid_on)} · {getReceiptMethodLabel(p)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[12.5px] font-bold text-[#059669] tabular-nums">
                        {formatMoney(p.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadReceiptPdf(p)}
                        disabled={downloadingReceiptId === p.id}
                        title="Download Receipt PDF"
                        className="h-7 w-7 rounded-md border border-[#E2E8F0] bg-white hover:bg-[#ECFDF5] inline-flex items-center justify-center text-[#059669] disabled:opacity-50"
                      >
                        {downloadingReceiptId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4E. Building Notices */}
          <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EEF2F6] flex items-center justify-between">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#D97706]" />
                Building Notices
              </h2>
              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold tabular-nums">
                {notices.length}
              </span>
            </div>

            {notices.length === 0 ? (
              <p className="px-5 py-7 text-center text-[12.5px] text-[#475569]">
                No building announcements right now.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2F6]">
                {notices.slice(0, 4).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNotice(n)}
                    className="w-full text-left px-5 py-3.5 hover:bg-[#F8FAFB] transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#475569]">
                        <span className="font-mono font-bold text-[#0F766E]">
                          {formatEntityId('notice', n.id)}
                        </span>
                        <span>·</span>
                        <span>{formatDate(n.publish_on)}</span>
                        {n.is_pinned && (
                          <Pin className="h-3 w-3 text-[#147A6E] shrink-0" title="Pinned" />
                        )}
                      </div>
                      <p className="text-[13px] font-semibold text-[#0F172A] mt-0.5 line-clamp-2">
                        {n.title}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#475569] shrink-0 mt-1" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 5. Bottom 3-Column Utility Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: My Flat & Agreement */}
        <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Home className="h-4 w-4 text-[#147A6E]" />
              My Flat &amp; Agreement
            </h3>
            {lease ? (
              <div className="space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Unit</span>
                  <span className="font-semibold text-[#0F172A]">
                    Flat {lease.unit_no}
                    {unitId ? ` · ${unitId}` : ''}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Building</span>
                  <span className="font-semibold text-[#0F172A] truncate">
                    {lease.building_name}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">Lease Term</span>
                  <span className="font-medium text-[#334155] tabular-nums">
                    {formatDate(lease.start_date)} – {formatDate(lease.end_date)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#475569]">KYC Status</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {tenant.nid_verified ? 'NID Verified' : 'Pending'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[12.5px] text-[#475569]">
                Your unit and lease terms will appear once assigned by management.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={downloadingAgreement || !lease}
            onClick={handleDownloadAgreement}
            className="w-full h-9 rounded-xl border-[#147A6E]/30 text-[#0F766E] hover:bg-teal-50 gap-1.5 text-[12.5px] font-semibold"
          >
            {downloadingAgreement ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Download Agreement PDF
          </Button>
        </section>

        {/* Card 2: Deposits & Lease Rules */}
        <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0284C7]" />
              Deposits &amp; Lease Rules
            </h3>
            <div className="space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Security Deposit</span>
                <span className="font-bold text-[#059669] tabular-nums">
                  {formatMoney(securityBalance)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Advance Balance</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(advanceBalance)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Monthly Due Day</span>
                <span className="font-medium text-[#334155]">
                  {lease ? `${formatOrdinal(lease.due_day || 5)} of month` : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Grace Period</span>
                <span className="font-medium text-[#334155]">
                  {lease ? `${lease.grace_days || 0} day(s)` : '—'}
                </span>
              </div>
            </div>
          </div>
          <Link
            to="/portal/lease"
            className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F7F9FA] text-[#0F172A] text-[12.5px] font-semibold transition-colors"
          >
            <FileText className="h-3.5 w-3.5 text-[#147A6E]" />
            Open Deposit Ledger
          </Link>
        </section>

        {/* Card 3: Quick Actions */}
        <section className="rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <h3 className="text-[14.5px] font-bold text-[#0F172A]">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to={payDeepLink}
              className="rounded-xl border border-[#E2E8F0] hover:border-[#147A6E]/40 hover:bg-emerald-50/40 p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
            >
              <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CreditCard className="h-4 w-4" />
              </span>
              <span className="text-[12px] font-semibold text-[#0F172A]">Pay Rent</span>
            </Link>
            <Link
              to="/portal/service-desk"
              className="rounded-xl border border-[#E2E8F0] hover:border-[#147A6E]/40 hover:bg-amber-50/40 p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
            >
              <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </span>
              <span className="text-[12px] font-semibold text-[#0F172A]">Request Repair</span>
            </Link>
            <button
              type="button"
              onClick={handleDownloadAgreement}
              disabled={downloadingAgreement || !lease}
              className="rounded-xl border border-[#E2E8F0] hover:border-[#147A6E]/40 hover:bg-teal-50/40 p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <span className="h-9 w-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                {downloadingAgreement ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
              </span>
              <span className="text-[12px] font-semibold text-[#0F172A]">Agreement PDF</span>
            </button>
            <Link
              to="/portal/profile"
              className="rounded-xl border border-[#E2E8F0] hover:border-[#147A6E]/40 hover:bg-sky-50/40 p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
            >
              <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                <UserCog className="h-4 w-4" />
              </span>
              <span className="text-[12px] font-semibold text-[#0F172A]">My Profile</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Bill Breakdown Modal */}
      <Dialog
        open={Boolean(breakdownInvoice)}
        onOpenChange={(open) => !open && setBreakdownInvoice(null)}
      >
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl border-[#EEF2F6]">
          <DialogHeader className="px-6 py-4 border-b border-[#EEF2F6]">
            <div className="flex items-center justify-between gap-2 pr-6">
              <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
                {breakdownInvoice?.invoice_no} Breakdown
              </DialogTitle>
              {breakdownInvoice && <StatusBadge status={breakdownInvoice.status} />}
            </div>
            <DialogDescription className="text-[12px] text-[#475569]">
              {breakdownInvoice?.building_name} · Unit {breakdownInvoice?.unit_no} ·{' '}
              {formatBillingMonth(breakdownInvoice?.billing_month)}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto text-[12px]">
            {Array.isArray(breakdownInvoice?.items) && breakdownInvoice.items.length > 0 ? (
              <div className="border border-[#EEF2F6] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4F7FA] border-b border-[#EEF2F6] text-[10.5px] font-bold uppercase text-[#334155]">
                      <th className="px-3 py-2">Charge</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {breakdownInvoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2">
                          <span className="font-medium text-[#0F172A] block">{item.description}</span>
                          <span className="text-[10.5px] text-[#475569]">
                            {formatHumanLabel(item.item_type)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#475569]">
                          {Number(item.quantity || 0).toFixed(0)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#0F172A]">
                          {formatMoney(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[#475569] text-center py-4">
                No itemized lines available. Download the PDF statement for details.
              </p>
            )}

            <div className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#475569]">Total Billed</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatMoney(breakdownInvoice?.total)}
                </span>
              </div>
              <div className="flex justify-between text-[#059669]">
                <span>Amount Paid</span>
                <span className="tabular-nums">{formatMoney(breakdownInvoice?.paid_amount)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#EEF2F6] text-[13px] font-bold text-[#0F172A]">
                <span>Balance Due</span>
                <span className="tabular-nums text-[#0F766E]">
                  {formatMoney(
                    Math.max(
                      0,
                      Number(breakdownInvoice?.total || 0) -
                        Number(breakdownInvoice?.paid_amount || 0)
                    )
                  )}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-[#EEF2F6] gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => breakdownInvoice && handleDownloadInvoicePdf(breakdownInvoice)}
              disabled={downloadingInvoiceId === breakdownInvoice?.id}
              className="border-[#E2E8F0] rounded-lg gap-1.5"
            >
              {downloadingInvoiceId === breakdownInvoice?.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              PDF
            </Button>
            {breakdownInvoice &&
              Number(breakdownInvoice.total) - Number(breakdownInvoice.paid_amount) > 0 && (
                <Button asChild className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-lg">
                  <Link to={`/portal/invoices?pay=${breakdownInvoice.id}`}>Pay Now</Link>
                </Button>
              )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notice Reader Modal */}
      <Dialog
        open={Boolean(selectedNotice)}
        onOpenChange={(open) => !open && setSelectedNotice(null)}
      >
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl border-[#EEF2F6]">
          <DialogHeader className="px-6 py-4 border-b border-[#EEF2F6]">
            <div className="flex items-center gap-2 flex-wrap pr-6">
              {selectedNotice && (
                <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] border border-[#147A6E]/20">
                  {formatEntityId('notice', selectedNotice.id)}
                </span>
              )}
              {selectedNotice?.is_pinned && <StatusBadge status="ACTIVE" label="Pinned" />}
            </div>
            <DialogTitle className="text-[16px] font-bold text-[#0F172A] mt-1">
              {selectedNotice?.title}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {selectedNotice?.building_name || 'All Buildings'} · Published{' '}
              {formatDate(selectedNotice?.publish_on)}
              {selectedNotice?.expires_on ? ` · Expires ${formatDate(selectedNotice.expires_on)}` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            <p className="whitespace-pre-line text-[13px] text-[#334155] leading-relaxed">
              {selectedNotice?.body}
            </p>
          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-[#EEF2F6]">
            <Button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-lg"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
