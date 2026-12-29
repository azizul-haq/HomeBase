import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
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
  getDocumentUrl,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  Bell,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  FileText,
  Home,
  Loader2,
  Pin,
  RefreshCw,
  ShieldCheck,
  UserCog,
  Wrench,
} from 'lucide-react';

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

export default function TenantDashboardPage() {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [breakdownInvoice, setBreakdownInvoice] = useState(null);
  const [downloadingAgreement, setDownloadingAgreement] = useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [dashRes, invRes] = await Promise.allSettled([
        api.get('/portal/dashboard'),
        api.get('/portal/invoices'),
      ]);

      if (dashRes.status === 'fulfilled') {
        const payload = dashRes.value?.data || null;
        setData(payload);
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
    } catch (err) {
      setLoadError(err.message || 'Could not load your resident dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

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

  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) => new Date(b.billing_month) - new Date(a.billing_month))
      .slice(0, 6);
  }, [invoices]);

  const computedDue = useMemo(() => {
    return invoices
      .filter((i) => i.status !== 'CANCELLED')
      .reduce(
        (sum, i) => sum + Math.max(0, (Number(i.total) || 0) - (Number(i.paid_amount) || 0)),
        0
      );
  }, [invoices]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-[104px] w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-8 h-80 rounded-xl" />
          <div className="lg:col-span-4 space-y-5">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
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
  const unitId = lease?.unit_id ? formatEntityId('unit', lease.unit_id) : null;

  const securityBalance = Number(financials.security_balance || 0);
  const advanceBalance = Number(financials.advance_balance || 0);
  const totalDeposits = securityBalance + advanceBalance;
  const totalDue = Number(financials.total_outstanding_dues ?? computedDue);
  const nextDueDate = financials.next_due_date || null;
  const openRequestsCount =
    Number(data?.open_maintenance_count || 0) + Number(data?.open_complaints_count || 0);

  const daysToDue = nextDueDate
    ? Math.ceil(
        (new Date(nextDueDate) - new Date(new Date().toISOString().slice(0, 10))) / 86400000
      )
    : null;
  const isOverdue = totalDue > 0 && daysToDue !== null && daysToDue < 0;

  return (
    <div className="space-y-5">
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={loadDashboard}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* Compact Dark-Teal Resident Banner */}
      <section className="rounded-2xl bg-[#122D2D] py-5 px-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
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
              <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-white truncate">
                Welcome back, {displayName}
              </h1>
              {lease && (
                <span className="inline-flex items-center rounded-full bg-[#17CF97]/15 text-[#17CF97] border border-[#17CF97]/30 px-2.5 py-0.5 text-[11px] font-semibold">
                  Active Lease
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-[#C2D8D8] mt-0.5 truncate">
              {lease
                ? `Flat ${lease.unit_no} · ${lease.building_name}${agreementId ? ` · ${agreementId}` : ''}${tenantId ? ` · ${tenantId}` : ''}`
                : `${tenantId ? `${tenantId} · ` : ''}No active lease assigned yet`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/portal/invoices"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors"
          >
            <CreditCard className="h-4 w-4" />
            {totalDue > 0 ? 'Pay Rent' : 'View Bills'}
          </Link>
          <Link
            to="/portal/service-desk"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#183939] border border-[#2A5858] hover:bg-[#1E4747] text-white text-[13px] font-semibold transition-colors"
          >
            <Wrench className="h-4 w-4" />
            Request Repair
          </Link>
        </div>
      </section>

      {/* Row 1 — 4 Compact KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E5EAEB] bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#64748B]">Current Due</p>
          <p
            className={`text-[22px] font-bold tabular-nums leading-tight mt-1 ${
              totalDue > 0 ? 'text-[#E11D48]' : 'text-[#059669]'
            }`}
          >
            {formatMoney(totalDue)}
          </p>
          <p
            className={`text-[11.5px] mt-1 ${
              isOverdue ? 'text-[#E11D48] font-medium' : 'text-[#64748B]'
            }`}
          >
            {totalDue === 0
              ? 'All caught up'
              : nextDueDate
                ? `${isOverdue ? 'Overdue · Due' : 'Due'} ${formatDate(nextDueDate)}`
                : 'Balance pending'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5EAEB] bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#64748B]">Monthly Rent</p>
          <p className="text-[22px] font-bold text-[#0F172A] tabular-nums leading-tight mt-1">
            {formatMoney(lease?.monthly_rent || 0)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">
            {lease
              ? `Due ${formatOrdinal(lease.due_day || 5)} of every month`
              : 'No active lease'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5EAEB] bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#64748B]">Deposits Held</p>
          <p className="text-[22px] font-bold text-[#0F172A] tabular-nums leading-tight mt-1">
            {formatMoney(totalDeposits)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1 truncate">
            Security {formatMoney(securityBalance)} · Advance {formatMoney(advanceBalance)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5EAEB] bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#64748B]">Open Requests</p>
          <p className="text-[22px] font-bold text-[#0F172A] tabular-nums leading-tight mt-1">
            {openRequestsCount}
          </p>
          <Link
            to="/portal/service-desk"
            className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#147A6E] hover:underline mt-1"
          >
            Service Desk <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Row 2 — Practical 8/4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Recent Monthly Bills Table */}
        <section className="lg:col-span-8 rounded-xl border border-[#E5EAEB] bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5EAEB] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#0F172A]">Recent Monthly Bills</h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Base rent, service charge &amp; metered utilities
              </p>
            </div>
            <Link
              to="/portal/invoices"
              className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#147A6E] hover:underline shrink-0"
            >
              View all bills <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#F7F9FA] border-b border-[#E5EAEB] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                  <th className="py-2.5 px-5">Invoice</th>
                  <th className="py-2.5 px-3">Month</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Paid</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-5 text-center text-[13px] text-[#64748B]">
                      No monthly invoices generated yet.
                    </td>
                  </tr>
                ) : (
                  recentInvoices.map((inv) => {
                    const tot = Number(inv.total) || 0;
                    const pd = Number(inv.paid_amount) || 0;
                    const due = Math.max(0, tot - pd);
                    const isUnpaid = due > 0 && inv.status !== 'CANCELLED';
                    return (
                      <tr key={inv.id} className="hover:bg-[#F8FAFB] transition-colors">
                        <td className="py-3 px-5 font-mono text-[12px] font-semibold text-[#0F172A] whitespace-nowrap">
                          {inv.invoice_no || formatEntityId('invoice', inv.id)}
                        </td>
                        <td className="py-3 px-3 text-[#334155] whitespace-nowrap">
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
                              className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F4F7FA] inline-flex items-center justify-center text-[#475569] transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadInvoicePdf(inv)}
                              disabled={downloadingInvoiceId === inv.id}
                              title="Download Invoice PDF"
                              className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F4F7FA] inline-flex items-center justify-center text-[#0F766E] disabled:opacity-50 transition-colors"
                            >
                              {downloadingInvoiceId === inv.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#147A6E]" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                            </button>
                            {isUnpaid && (
                              <Link
                                to="/portal/invoices"
                                className="h-7 px-2.5 rounded-md bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[11.5px] font-semibold inline-flex items-center transition-colors"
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
        </section>

        {/* Right: Building Notices + My Flat & Quick Links */}
        <div className="lg:col-span-4 space-y-5">
          {/* Building Notices */}
          <section className="rounded-xl border border-[#E5EAEB] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#147A6E]" />
                Building Notices
              </h2>
              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[#E6F4F2] text-[#0F766E] text-[11px] font-bold tabular-nums">
                {notices.length}
              </span>
            </div>

            {notices.length === 0 ? (
              <p className="px-5 py-7 text-center text-[12.5px] text-[#64748B]">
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
                      <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                        <span className="font-mono font-semibold text-[#0F766E]">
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
                    <ChevronRight className="h-4 w-4 text-[#94A3B8] shrink-0 mt-1" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* My Flat & Quick Links */}
          <section className="rounded-xl border border-[#E5EAEB] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <Home className="h-4 w-4 text-[#147A6E]" />
                My Flat &amp; Quick Links
              </h2>
            </div>

            <div className="px-5 py-3.5 border-b border-[#EEF2F6] bg-[#F7F9FA] text-[12.5px] space-y-1.5">
              {lease ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Unit</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      Flat {lease.unit_no}
                      {unitId ? ` · ${unitId}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Building</span>
                    <span className="font-semibold text-[#0F172A] truncate">
                      {lease.building_name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Lease Term</span>
                    <span className="font-medium text-[#334155] tabular-nums">
                      {formatDate(lease.start_date)} – {formatDate(lease.end_date)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Verification</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#059669]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {tenant.nid_verified ? 'NID Verified' : 'Pending'}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-[#64748B] py-1">
                  Your lease terms will appear here once assigned by your landlord.
                </p>
              )}
            </div>

            <div className="divide-y divide-[#EEF2F6]">
              <Link
                to="/portal/lease"
                className="flex items-center justify-between px-5 py-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFB] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[#147A6E]" />
                  View Lease &amp; Meter History
                </span>
                <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
              </Link>
              <button
                type="button"
                onClick={handleDownloadAgreement}
                disabled={downloadingAgreement || !lease}
                className="w-full flex items-center justify-between px-5 py-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFB] transition-colors disabled:opacity-50"
              >
                <span className="flex items-center gap-2.5">
                  {downloadingAgreement ? (
                    <Loader2 className="h-4 w-4 text-[#147A6E] animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 text-[#147A6E]" />
                  )}
                  Download Agreement PDF
                </span>
                <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
              </button>
              <Link
                to="/portal/profile"
                className="flex items-center justify-between px-5 py-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFB] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <UserCog className="h-4 w-4 text-[#147A6E]" />
                  Update Emergency Contact
                </span>
                <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
              </Link>
            </div>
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
            <DialogDescription className="text-[12px] text-[#64748B]">
              {breakdownInvoice?.building_name} · Unit {breakdownInvoice?.unit_no} ·{' '}
              {formatBillingMonth(breakdownInvoice?.billing_month)}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto text-[12px]">
            {Array.isArray(breakdownInvoice?.items) && breakdownInvoice.items.length > 0 ? (
              <div className="border border-[#EEF2F6] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4F7FA] border-b border-[#EEF2F6] text-[10px] font-bold uppercase text-[#64748B]">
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
                          <span className="text-[10px] text-[#64748B]">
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
              <p className="text-[#64748B] text-center py-4">
                No itemized lines available. Download the PDF statement for details.
              </p>
            )}

            <div className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Billed</span>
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
                  <Link to="/portal/invoices">Pay Now</Link>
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
            <DialogDescription className="text-[12px] text-[#64748B]">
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
