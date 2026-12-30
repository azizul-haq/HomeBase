import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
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
  CreditCard,
  Download,
  Eye,
  FileText,
  Home,
  Loader2,
  Phone,
  Pin,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  Wrench,
  X,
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
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};
  const searchInputRef = useRef(null);

  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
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
      const [dashRes, invRes, maintRes] = await Promise.allSettled([
        api.get('/portal/dashboard'),
        api.get('/portal/invoices'),
        api.get('/portal/maintenance'),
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

  // Global Ctrl/Cmd + K shortcut to focus search bar; Escape clears
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleDownloadAgreement = useCallback(async () => {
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
  }, [data?.lease?.id]);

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
    return source.slice(0, 5);
  }, [billFilter, sortedInvoices, unpaidInvoicesList]);

  const earliestUnpaid = useMemo(() => {
    if (data?.unpaid_invoices?.[0]) {
      const id = data.unpaid_invoices[0].id;
      return invoices.find((i) => i.id === id) || data.unpaid_invoices[0];
    }
    return (
      [...unpaidInvoicesList].sort((a, b) => new Date(a.due_date) - new Date(b.due_date))[0] ||
      null
    );
  }, [data?.unpaid_invoices, invoices, unpaidInvoicesList]);

  const computedDue = useMemo(() => {
    return unpaidInvoicesList.reduce(
      (sum, i) => sum + Math.max(0, (Number(i.total) || 0) - (Number(i.paid_amount) || 0)),
      0
    );
  }, [unpaidInvoicesList]);

  const activeTickets = useMemo(() => {
    return maintenance
      .filter(
        (t) =>
          !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(String(t.status || '').toUpperCase())
      )
      .slice(0, 2);
  }, [maintenance]);

  // Unified Live Search Results across bills, receipts, repairs, notices, and quick pages
  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;

    const receiptsSource = Array.isArray(data?.recent_payments) ? data.recent_payments : [];
    const noticesSource = Array.isArray(data?.notices) ? data.notices : [];

    const matchedInvoices = sortedInvoices
      .filter((inv) => {
        const hay = `${inv.invoice_no || ''} ${formatEntityId('invoice', inv.id)} ${formatBillingMonth(inv.billing_month)} ${inv.status || ''} ${inv.total || ''}`.toLowerCase();
        return hay.includes(trimmedQuery);
      })
      .slice(0, 4);

    const matchedReceipts = receiptsSource
      .filter((p) => {
        const hay = `${p.receipt_no || ''} ${formatEntityId('payment', p.id)} ${getReceiptMethodLabel(p)} ${p.invoice_no || ''} ${p.amount || ''} ${formatDate(p.paid_on)}`.toLowerCase();
        return hay.includes(trimmedQuery);
      })
      .slice(0, 4);

    const matchedRepairs = maintenance
      .filter((m) => {
        const hay = `${formatEntityId('maintenance', m.id)} ${m.title || ''} ${m.category || ''} ${m.status || ''} ${m.mechanic_name || ''} ${m.description || ''}`.toLowerCase();
        return hay.includes(trimmedQuery);
      })
      .slice(0, 4);

    const matchedNotices = noticesSource
      .filter((n) => {
        const hay = `${formatEntityId('notice', n.id)} ${n.title || ''} ${n.body || ''}`.toLowerCase();
        return hay.includes(trimmedQuery);
      })
      .slice(0, 4);

    const quickPages = [
      {
        id: 'page-lease',
        label: 'My Lease & Meters',
        meta: 'Agreement terms, deposit ledger & meter readings',
        icon: FileText,
        keywords: 'lease agreement deposit meter reading electricity utility unit',
        onSelect: () => navigate('/portal/lease'),
      },
      {
        id: 'page-bills',
        label: 'Bills & Receipts',
        meta: 'All invoices, payment sandbox & receipt PDFs',
        icon: Receipt,
        keywords: 'bill invoice receipt payment pay bkash nagad card bank',
        onSelect: () => navigate('/portal/invoices'),
      },
      {
        id: 'page-service',
        label: 'Service Desk',
        meta: 'Submit a repair ticket or complaint',
        icon: Wrench,
        keywords: 'repair maintenance complaint plumber electrician ticket',
        onSelect: () => navigate('/portal/service-desk'),
      },
      {
        id: 'page-profile',
        label: 'My Profile',
        meta: 'Photo, phone, emergency contact & password',
        icon: UserCog,
        keywords: 'profile photo phone emergency contact password nid',
        onSelect: () => navigate('/portal/profile'),
      },
      ...(data?.lease?.id
        ? [
            {
              id: 'action-agreement-pdf',
              label: 'Download Agreement PDF',
              meta: `${formatEntityId('agreement', data.lease.id)} · Official lease copy`,
              icon: Download,
              keywords: 'download agreement lease pdf contract',
              onSelect: () => handleDownloadAgreement(),
            },
          ]
        : []),
    ].filter((item) =>
      `${item.label} ${item.meta} ${item.keywords}`.toLowerCase().includes(trimmedQuery)
    );

    const totalMatches =
      matchedInvoices.length +
      matchedReceipts.length +
      matchedRepairs.length +
      matchedNotices.length +
      quickPages.length;

    return {
      invoices: matchedInvoices,
      receipts: matchedReceipts,
      repairs: matchedRepairs,
      notices: matchedNotices,
      pages: quickPages,
      totalMatches,
    };
  }, [
    trimmedQuery,
    sortedInvoices,
    data?.recent_payments,
    data?.notices,
    data?.lease?.id,
    maintenance,
    navigate,
    handleDownloadAgreement,
  ]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[80px] w-full rounded-2xl" />
        <Skeleton className="h-[46px] w-full rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <Skeleton className="xl:col-span-8 h-72 rounded-2xl" />
          <div className="xl:col-span-4 space-y-4">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  const tenant = data?.tenant || {};
  const lease = data?.lease || null;
  const financials = data?.financials || {};
  const notices = Array.isArray(data?.notices) ? data.notices : [];

  const displayName = tenant.full_name || user?.name || 'Resident';
  const avatarUrl = tenant.photo_url || user?.photo_url || null;
  const showAvatarImg = Boolean(avatarUrl && !avatarFailed);
  const tenantId = tenant.id ? formatEntityId('tenant', tenant.id) : null;
  const agreementId = lease?.id ? formatEntityId('agreement', lease.id) : null;

  const securityBalance = Number(financials.security_balance || 0);
  const advanceBalance = Number(financials.advance_balance || 0);
  const totalDeposits = securityBalance + advanceBalance;
  const totalDue = Number(financials.total_outstanding_dues ?? computedDue);
  const nextDueDate = financials.next_due_date || earliestUnpaid?.due_date || null;
  const daysUntilExpiry =
    lease && lease.days_until_expiry !== undefined && lease.days_until_expiry !== null
      ? Number(lease.days_until_expiry)
      : null;

  const openRepairsCount = maintenance.filter(
    (t) =>
      !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(String(t.status || '').toUpperCase())
  ).length;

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
    <div className="space-y-4">
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] text-rose-800">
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

      {/* 1. Compact Welcome Strip */}
      <section className="rounded-2xl bg-[#122D2D] py-4 px-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5 min-w-0">
          {showAvatarImg ? (
            <img
              src={getDocumentUrl(avatarUrl)}
              alt={displayName}
              onError={() => setAvatarFailed(true)}
              className="h-11 w-11 rounded-full object-cover border-2 border-[#17CF97]/50 shrink-0"
            />
          ) : (
            <div className="h-11 w-11 rounded-full bg-[#147A6E] text-white font-bold text-[15px] flex items-center justify-center shrink-0">
              {getInitials(displayName)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] font-bold tracking-tight text-white truncate">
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to={payDeepLink}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors"
          >
            <CreditCard className="h-4 w-4" />
            {totalDue > 0 ? 'Pay Rent' : 'View Bills'}
          </Link>
          <Link
            to="/portal/service-desk"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#183939] border border-[#2A5858] hover:bg-[#1E4747] text-white text-[13px] font-semibold transition-colors"
          >
            <Wrench className="h-4 w-4 text-[#FBBF24]" />
            Request Repair
          </Link>
          {lease && (
            <button
              type="button"
              onClick={handleDownloadAgreement}
              disabled={downloadingAgreement}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#183939] border border-[#2A5858] hover:bg-[#1E4747] text-[#E2F1F0] text-[13px] font-semibold transition-colors disabled:opacity-60"
            >
              {downloadingAgreement ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#17CF97]" />
              ) : (
                <Download className="h-4 w-4 text-[#17CF97]" />
              )}
              Agreement PDF
            </button>
          )}
        </div>
      </section>

      {/* 2. Prominent Unified Live Search Bar */}
      <section className="relative">
        <div className="flex items-center gap-2.5 h-12 px-4 rounded-xl border border-[#CBD5E1] bg-white shadow-sm focus-within:border-[#147A6E] focus-within:ring-2 focus-within:ring-[#147A6E]/15 transition-all">
          <Search className="h-4.5 w-4.5 text-[#147A6E] shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoices (INV-), receipts (MR-), repairs (MNT-), notices, or actions..."
            aria-label="Search dashboard"
            className="flex-1 bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-slate-500 outline-none min-w-0"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className="h-7 w-7 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155] shrink-0"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#334155] shrink-0">
              Ctrl K
            </kbd>
          )}
        </div>

        {/* Categorized Live Search Results Panel */}
        {searchResults && (
          <div className="mt-2 rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_14px_36px_-10px_rgba(15,23,42,0.16)] overflow-hidden divide-y divide-[#EEF2F6] max-h-[420px] overflow-y-auto">
            {searchResults.totalMatches === 0 ? (
              <div className="px-5 py-7 text-center text-[13px] text-[#475569]">
                No matching bills, receipts, repairs, or notices found for{' '}
                <strong className="text-[#0F172A]">&ldquo;{searchQuery.trim()}&rdquo;</strong>.
              </div>
            ) : (
              <>
                {searchResults.invoices.length > 0 && (
                  <div className="p-3 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Bills &amp; Invoices
                    </div>
                    {searchResults.invoices.map((inv) => {
                      const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                      return (
                        <div
                          key={`s-inv-${inv.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setBreakdownInvoice(inv)}
                            className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                          >
                            <Receipt className="h-4 w-4 text-[#059669] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-[#0F172A] flex items-center gap-2">
                                <span className="font-mono text-[#0F766E]">
                                  {inv.invoice_no || formatEntityId('invoice', inv.id)}
                                </span>
                                <span className="font-medium text-[#475569]">
                                  {formatBillingMonth(inv.billing_month)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[12.5px] font-bold text-[#0F172A] tabular-nums">
                              {formatMoney(inv.total)}
                            </span>
                            <StatusBadge status={inv.status} />
                            <button
                              type="button"
                              onClick={() => handleDownloadInvoicePdf(inv)}
                              disabled={downloadingInvoiceId === inv.id}
                              className="h-7 px-2 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#059669] inline-flex items-center gap-1"
                            >
                              {downloadingInvoiceId === inv.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              PDF
                            </button>
                            {due > 0 && inv.status !== 'CANCELLED' && (
                              <Link
                                to={`/portal/invoices?pay=${inv.id}`}
                                className="h-7 px-2.5 rounded-md bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[11px] font-semibold inline-flex items-center"
                              >
                                Pay
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {searchResults.receipts.length > 0 && (
                  <div className="p-3 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Payment Receipts
                    </div>
                    {searchResults.receipts.map((p) => (
                      <div
                        key={`s-pay-${p.id}`}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />
                          <div className="min-w-0">
                            <div className="font-mono text-[13px] font-bold text-[#0F172A] truncate">
                              {p.receipt_no || formatEntityId('payment', p.id)}
                            </div>
                            <div className="text-[11.5px] text-[#475569] truncate">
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
                            className="h-7 px-2.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#059669] inline-flex items-center gap-1"
                          >
                            {downloadingReceiptId === p.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Download className="h-3 w-3" />
                            )}
                            PDF
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {searchResults.repairs.length > 0 && (
                  <div className="p-3 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Repairs
                    </div>
                    {searchResults.repairs.map((m) => (
                      <Link
                        key={`s-mnt-${m.id}`}
                        to="/portal/service-desk"
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Wrench className="h-4 w-4 text-[#D97706] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0F172A] truncate">
                              <span className="font-mono text-[#0F766E] mr-2">
                                {formatEntityId('maintenance', m.id)}
                              </span>
                              {m.title}
                            </div>
                            <div className="text-[11.5px] text-[#475569] truncate">
                              {m.category}
                              {m.mechanic_name ? ` · ${m.mechanic_name}` : ''}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={m.status} label={formatHumanLabel(m.status)} />
                      </Link>
                    ))}
                  </div>
                )}

                {searchResults.notices.length > 0 && (
                  <div className="p-3 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Building Notices
                    </div>
                    {searchResults.notices.map((n) => (
                      <button
                        key={`s-ntc-${n.id}`}
                        type="button"
                        onClick={() => setSelectedNotice(n)}
                        className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Bell className="h-4 w-4 text-[#D97706] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0F172A] truncate">
                              <span className="font-mono text-[#0F766E] mr-2">
                                {formatEntityId('notice', n.id)}
                              </span>
                              {n.title}
                            </div>
                            <div className="text-[11.5px] text-[#475569]">
                              {formatDate(n.publish_on)}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#475569] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.pages.length > 0 && (
                  <div className="p-3 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Quick Pages &amp; Actions
                    </div>
                    {searchResults.pages.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onSelect}
                          className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 text-[#147A6E] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-[#0F172A]">
                                {item.label}
                              </div>
                              <div className="text-[11.5px] text-[#475569] truncate">
                                {item.meta}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[#475569] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {/* 3. Slim Conditional Action Strip (Only when Due > 0 or Lease <= 60 days) */}
      {totalDue > 0 && earliestUnpaid ? (
        <section
          className={`rounded-xl border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
            isOverdue
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 text-[13px]">
            <AlertCircle
              className={`h-4 w-4 shrink-0 ${isOverdue ? 'text-rose-700' : 'text-amber-700'}`}
            />
            <span className="truncate">
              <strong className="font-mono">{earliestUnpaid.invoice_no}</strong> ·{' '}
              <strong className="tabular-nums">
                {formatMoney(
                  earliestUnpaid.due_amount ??
                    Math.max(0, Number(earliestUnpaid.total) - Number(earliestUnpaid.paid_amount))
                )}
              </strong>{' '}
              {isOverdue ? 'overdue' : 'due'}
              {nextDueDate ? ` on ${formatDate(nextDueDate)}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {Array.isArray(earliestUnpaid.items) && (
              <button
                type="button"
                onClick={() => setBreakdownInvoice(earliestUnpaid)}
                className="h-8 px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#0F172A] inline-flex items-center gap-1"
              >
                <Eye className="h-3.5 w-3.5" /> Breakdown
              </button>
            )}
            <Link
              to={payDeepLink}
              className="h-8 px-3.5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold inline-flex items-center gap-1"
            >
              Pay Now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      ) : (
        lease &&
        daysUntilExpiry !== null &&
        daysUntilExpiry <= 60 && (
          <section className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-teal-900 text-[13px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <CalendarClock className="h-4 w-4 text-teal-700 shrink-0" />
              <span className="truncate">
                Lease <strong>{agreementId}</strong> ends in{' '}
                <strong>{Math.max(0, daysUntilExpiry)} day(s)</strong> ({formatDate(lease.end_date)}).
              </span>
            </div>
            <Link
              to="/portal/lease"
              className="h-8 px-3.5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold inline-flex items-center gap-1 shrink-0"
            >
              View Lease <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )
      )}

      {/* 4. 4 Clickable Summary KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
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
          onClick={() => navigate('/portal/invoices')}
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
          onClick={() => navigate('/portal/lease')}
        />
        <KpiCard
          label="DEPOSITS HELD"
          value={formatMoney(totalDeposits)}
          subtitle={`Security ${formatMoney(securityBalance)} · Adv ${formatMoney(advanceBalance)}`}
          icon={ShieldCheck}
          accent="sky"
          onClick={() => navigate('/portal/lease')}
        />
        <KpiCard
          label="OPEN REPAIRS"
          value={openRepairsCount}
          subtitle={openRepairsCount > 0 ? 'View progress & technician' : 'All clear'}
          icon={Wrench}
          accent="amber"
          onClick={() => navigate('/portal/service-desk')}
        />
      </div>

      {/* 5. Clean 2-Column Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Recent Monthly Bills (up to 5 rows) */}
        <section className="xl:col-span-8 rounded-2xl border border-[#EEF2F6] bg-white shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EEF2F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#059669]" />
              Recent Monthly Bills
            </h2>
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
                All bills &amp; receipts <ChevronRight className="h-4 w-4" />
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

          {/* Mobile Stacked Cards */}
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

        {/* Right: Active Repairs + Building Notices */}
        <div className="xl:col-span-4 space-y-4">
          {/* Active Repairs */}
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
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <span className="text-[13px] text-[#475569] inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  No open repairs
                </span>
                <Link
                  to="/portal/service-desk"
                  className="text-[12px] font-semibold text-[#147A6E] hover:underline whitespace-nowrap"
                >
                  Request Repair
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF2F6]">
                {activeTickets.map((t) => (
                  <div key={t.id} className="p-4 space-y-2.5">
                    <div className="flex items-start gap-3">
                      {t.photo_url ? (
                        <img
                          src={getDocumentUrl(t.photo_url)}
                          alt={t.title}
                          className="h-10 w-10 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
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

                    <div className="rounded-lg bg-[#F7F9FA] border border-[#EEF2F6] px-3 py-2 space-y-1">
                      <CompactStepper status={t.status} />
                      <div className="flex justify-between text-[10px] font-semibold text-[#475569]">
                        <span>Open</span>
                        <span>Assigned</span>
                        <span>Progress</span>
                        <span>Done</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12px]">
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

          {/* Building Notices */}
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
              <p className="px-5 py-6 text-center text-[12.5px] text-[#475569]">
                No building announcements right now.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2F6]">
                {notices.slice(0, 4).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNotice(n)}
                    className="w-full text-left px-5 py-3 hover:bg-[#F8FAFB] transition-colors flex items-start justify-between gap-3"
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
