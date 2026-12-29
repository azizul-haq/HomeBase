import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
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
import { formatDate, formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Bell,
  Wallet,
  ShieldCheck,
  FileText,
  CreditCard,
  Wrench,
  Download,
  Calendar,
  Pin,
  Receipt,
  TrendingUp,
} from 'lucide-react';

function getMonthShort(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val).slice(0, 7);
  return d.toLocaleDateString('en-US', { month: 'short' });
}

function getDateBadge(val) {
  if (!val) return { month: 'NEW', day: '•' };
  const d = new Date(val);
  if (isNaN(d.getTime())) return { month: 'REQ', day: '•' };
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }),
    day: String(d.getDate()),
  };
}

export default function TenantDashboardPage() {
  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [downloadingAgreement, setDownloadingAgreement] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [dashRes, invRes, mntRes, cmpRes] = await Promise.allSettled([
          api.get('/portal/dashboard'),
          api.get('/portal/invoices'),
          api.get('/portal/maintenance'),
          api.get('/portal/complaints'),
        ]);
        if (dashRes.status === 'fulfilled') setData(dashRes.value.data || null);
        if (invRes.status === 'fulfilled') {
          const list = invRes.value.data?.data || invRes.value.data || [];
          setInvoices(Array.isArray(list) ? list : []);
        }
        if (mntRes.status === 'fulfilled') {
          setMaintenance(Array.isArray(mntRes.value.data) ? mntRes.value.data : []);
        }
        if (cmpRes.status === 'fulfilled') {
          setComplaints(Array.isArray(cmpRes.value.data) ? cmpRes.value.data : []);
        }
      } catch (err) {
        console.error('Failed to load resident dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleDownloadAgreement = async () => {
    const leaseId = data?.lease?.id;
    if (!leaseId) {
      toast.info('No active lease agreement available yet.');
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

  const overviewInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) => new Date(b.billing_month) - new Date(a.billing_month))
      .slice(0, 5);
  }, [invoices]);

  const chartBars = useMemo(() => {
    return [...overviewInvoices].reverse().map((inv) => {
      const total = Number(inv.total) || 0;
      const paid = Number(inv.paid_amount) || 0;
      const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
      return {
        id: inv.id,
        label: getMonthShort(inv.billing_month),
        pct,
        total,
        paid,
      };
    });
  }, [overviewInvoices]);

  const totals = useMemo(() => {
    const billed = invoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const paid = invoices.reduce((s, i) => s + (Number(i.paid_amount) || 0), 0);
    const due = Math.max(0, billed - paid);
    const pct = billed > 0 ? Math.min(100, Math.round((paid / billed) * 100)) : 100;
    return { billed, paid, due, pct };
  }, [invoices]);

  const openRequests = useMemo(() => {
    const m = maintenance
      .filter((r) => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(String(r.status || '').toUpperCase()))
      .map((r) => ({
        key: `mnt-${r.id}`,
        code: formatEntityId('maintenance', r.id),
        title: r.title,
        status: r.status,
        date: r.created_at,
      }));
    const c = complaints
      .filter((r) => !['RESOLVED', 'REJECTED'].includes(String(r.status || '').toUpperCase()))
      .map((r) => ({
        key: `cmp-${r.id}`,
        code: formatEntityId('complaint', r.id),
        title: r.subject,
        status: r.status,
        date: r.created_at,
      }));
    return [...m, ...c].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
  }, [maintenance, complaints]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-8 h-80 rounded-2xl" />
          <div className="lg:col-span-4 space-y-5">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    );
  }

  const tenant = data?.tenant || {};
  const lease = data?.lease || null;
  const financials = data?.financials || {};
  const notices = Array.isArray(data?.notices) ? data.notices : [];
  const securityBalance = Number(financials.security_balance || 0);
  const advanceBalance = Number(financials.advance_balance || 0);
  const totalDue = Number(financials.total_outstanding_dues ?? totals.due);
  const nextDueDate = financials.next_due_date || null;
  const daysToDue = nextDueDate
    ? Math.ceil((new Date(nextDueDate) - new Date(new Date().toISOString().slice(0, 10))) / 86400000)
    : null;
  const isOverdue = totalDue > 0 && daysToDue !== null && daysToDue < 0;
  const initials = String(tenant.full_name || 'R')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const noticeDotColors = ['bg-[#F59E0B]', 'bg-[#10B981]', 'bg-[#147A6E]', 'bg-[#F43F5E]'];

  return (
    <div className="space-y-5">
      {/* 1. Friendly Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-12 w-12 rounded-full bg-[#E6F4F2] border border-[#147A6E]/20 text-[#0F766E] font-bold text-base flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight truncate">
              Welcome, {tenant.full_name || 'Resident'}
            </h1>
            <p className="text-[12.5px] text-[#64748B] truncate">
              {tenant.id ? `${formatEntityId('tenant', tenant.id)} · ` : ''}
              {lease
                ? `Flat ${lease.unit_no} · ${lease.building_name} · ${formatEntityId('agreement', lease.id)}`
                : 'No active lease linked yet'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => notices[0] && setSelectedNotice(notices[0])}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] text-[12.5px] font-semibold text-[#334155] hover:border-[#147A6E]/30 transition-colors"
          >
            <Bell className="h-3.5 w-3.5 text-[#147A6E]" />
            {notices.length} {notices.length === 1 ? 'Notice' : 'Notices'}
          </button>
          <Link
            to="/portal/profile"
            className="inline-flex items-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12.5px] font-semibold transition-colors shadow-sm"
          >
            View Profile
          </Link>
        </div>
      </div>

      {/* 2. Asymmetric 8/4 Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Rent & Utility Overview */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#147A6E]" />
              Rent &amp; Utility Overview
            </h2>
            <span className="text-[12px] text-[#64748B]">Recent Billing Periods</span>
          </div>

          {/* Rounded Teal-to-Mint Vertical Summary Bars */}
          {chartBars.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
              {chartBars.map((bar) => (
                <div key={bar.id} className="flex flex-col items-center gap-2">
                  <div className="w-full h-24 rounded-xl bg-[#F4F7FA] p-1 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-lg bg-gradient-to-t from-[#147A6E] to-[#17CF97] transition-all"
                      style={{ height: `${Math.max(bar.pct, 8)}%` }}
                      title={`${bar.label}: ${bar.pct}% paid`}
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <div className="text-[11.5px] font-medium text-[#64748B]">{bar.label}</div>
                    <div className="text-[12px] font-bold text-[#147A6E] tabular-nums">
                      {bar.pct}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-[#F4F7FA] py-8 text-center text-[12.5px] text-[#64748B]">
              Billing chart will appear once your first monthly invoice is generated.
            </div>
          )}

          {/* Clean Itemized Billing Status Rows */}
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-[#EEF2F6] text-[10px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 px-2">Billed</th>
                  <th className="py-2 px-2">Paid</th>
                  <th className="py-2 px-2">Progress</th>
                  <th className="py-2 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {overviewInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#64748B]">
                      No monthly invoices recorded yet.
                    </td>
                  </tr>
                ) : (
                  overviewInvoices.map((inv) => {
                    const tot = Number(inv.total) || 0;
                    const pd = Number(inv.paid_amount) || 0;
                    const pct = tot > 0 ? Math.min(100, Math.round((pd / tot) * 100)) : 0;
                    return (
                      <tr key={inv.id}>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <div className="font-mono text-[11.5px] font-bold text-[#0F172A]">
                            {inv.invoice_no}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            {formatDate(inv.billing_month)}
                          </div>
                        </td>
                        <td className="py-3 px-2 tabular-nums text-[#334155] whitespace-nowrap">
                          {formatMoney(tot)}
                        </td>
                        <td className="py-3 px-2 tabular-nums font-medium text-[#059669] whitespace-nowrap">
                          {formatMoney(pd)}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <div className="flex items-center gap-2 min-w-[96px]">
                            <div className="h-2 flex-1 rounded-full bg-[#EEF2F6] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#10B981]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-[#334155] tabular-nums w-8 text-right">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pl-2 text-right whitespace-nowrap">
                          <StatusBadge status={inv.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Stacked Rent Summary + Active Lease & Deposits */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Card 1: Rent Summary */}
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#E6F4F2] text-[#147A6E] flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#0F172A] leading-tight">Rent Summary</h2>
                <p className="text-[11.5px] text-[#64748B]">
                  {lease ? `Monthly ${formatMoney(lease.monthly_rent)}` : 'Account balance'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Billed</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(totals.billed)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Paid</span>
                <span className="font-bold text-[#10B981] tabular-nums">
                  {formatMoney(totals.paid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Pending Due</span>
                <span className="font-bold text-[#F43F5E] tabular-nums">
                  {formatMoney(totalDue)}
                </span>
              </div>
            </div>

            <div className="h-2 rounded-full bg-[#EEF2F6] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#147A6E] to-[#17CF97] transition-all"
                style={{ width: `${totals.pct}%` }}
              />
            </div>

            <Link
              to="/portal/invoices"
              className="w-full h-10 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              {totalDue > 0 ? 'Pay Now' : 'View Bills & Receipts'}
            </Link>
          </div>

          {/* Card 2: Active Lease & Deposits */}
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3.5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-[#0F172A] leading-tight">
                    Lease &amp; Deposits
                  </h2>
                  <p className="text-[11.5px] text-[#64748B]">
                    {lease ? formatEntityId('agreement', lease.id) : 'Not assigned'}
                  </p>
                </div>
              </div>
              {lease && (
                <Link
                  to="/portal/lease"
                  className="text-[12px] font-semibold text-[#147A6E] hover:underline"
                >
                  Details
                </Link>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#F4F7FA] p-3 flex items-center justify-between text-[12.5px]">
                <div>
                  <div className="font-semibold text-[#0F172A]">Security Deposit</div>
                  <div className="text-[11px] text-[#64748B]">Refundable at move-out</div>
                </div>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(securityBalance)}
                </span>
              </div>

              <div
                className={`rounded-xl p-3 flex items-center justify-between text-[12.5px] ${
                  isOverdue ? 'bg-[#FFF1F2] border border-[#FECDD3]' : 'bg-[#F4F7FA]'
                }`}
              >
                <div>
                  <div className="font-semibold text-[#0F172A]">Advance Balance</div>
                  <div className={`text-[11px] ${isOverdue ? 'text-[#E11D48] font-medium' : 'text-[#64748B]'}`}>
                    {nextDueDate && totalDue > 0
                      ? isOverdue
                        ? `Overdue · Due ${formatDate(nextDueDate)}`
                        : `Next due ${formatDate(nextDueDate)}`
                      : 'All invoices current'}
                  </div>
                </div>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(advanceBalance)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom 3-Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Building Notices */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <h3 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#147A6E]" />
            Building Notices
          </h3>
          {notices.length === 0 ? (
            <p className="text-[12.5px] text-[#64748B] py-6 text-center">
              No announcements at this time.
            </p>
          ) : (
            <div className="space-y-2.5">
              {notices.slice(0, 4).map((n, idx) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="w-full text-left rounded-xl bg-[#F4F7FA] hover:bg-[#E6F4F2]/60 p-3 flex items-start gap-2.5 transition-colors"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      noticeDotColors[idx % noticeDotColors.length]
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold text-[#0F172A] truncate flex items-center gap-1.5">
                      {n.is_pinned && <Pin className="h-3 w-3 text-[#147A6E] shrink-0" />}
                      <span className="truncate">{n.title}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      <span className="font-mono text-[#0F766E]">
                        {formatEntityId('notice', n.id)}
                      </span>{' '}
                      · {formatDate(n.publish_on)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Open Service Requests */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#147A6E]" />
              Open Service Requests
            </h3>
            <Link
              to="/portal/service-desk"
              className="text-[11.5px] font-semibold text-[#147A6E] hover:underline"
            >
              View All
            </Link>
          </div>

          {openRequests.length === 0 ? (
            <div className="rounded-xl bg-[#F4F7FA] py-8 px-4 text-center space-y-2">
              <p className="text-[12.5px] text-[#64748B]">No open repair tickets or complaints.</p>
              <Link
                to="/portal/service-desk"
                className="inline-flex h-8 px-3 items-center rounded-lg bg-white border border-[#E2E8F0] text-[12px] font-semibold text-[#147A6E]"
              >
                New Request
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {openRequests.map((req) => {
                const db = getDateBadge(req.date);
                return (
                  <div
                    key={req.key}
                    className="rounded-xl bg-[#F4F7FA] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-xl bg-white border border-[#E2E8F0] flex flex-col items-center justify-center shrink-0 leading-none">
                        <span className="text-[9.5px] font-bold uppercase text-[#147A6E]">
                          {db.month}
                        </span>
                        <span className="text-[14px] font-bold text-[#0F172A] mt-0.5">
                          {db.day}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                          {req.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono">{req.code}</div>
                      </div>
                    </div>
                    <Link
                      to="/portal/service-desk"
                      className="h-8 px-3 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#147A6E]/40 text-[11.5px] font-semibold text-[#334155] inline-flex items-center shrink-0"
                    >
                      View
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions 2x2 */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <h3 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#147A6E]" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link
              to="/portal/lease"
              className="rounded-xl border border-[#D4DCDF] hover:border-[#147A6E] hover:bg-[#E6F4F2]/40 p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors"
            >
              <FileText className="h-5 w-5 text-[#147A6E]" />
              <span className="text-[12.5px] font-semibold text-[#0F766E]">My Lease</span>
            </Link>
            <Link
              to="/portal/invoices"
              className="rounded-xl border border-[#D4DCDF] hover:border-[#147A6E] hover:bg-[#E6F4F2]/40 p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors"
            >
              <CreditCard className="h-5 w-5 text-[#147A6E]" />
              <span className="text-[12.5px] font-semibold text-[#0F766E]">Pay Rent</span>
            </Link>
            <Link
              to="/portal/service-desk"
              className="rounded-xl border border-[#D4DCDF] hover:border-[#147A6E] hover:bg-[#E6F4F2]/40 p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors"
            >
              <Wrench className="h-5 w-5 text-[#147A6E]" />
              <span className="text-[12.5px] font-semibold text-[#0F766E]">Request Repair</span>
            </Link>
            <button
              type="button"
              onClick={handleDownloadAgreement}
              disabled={downloadingAgreement}
              className="rounded-xl border border-[#D4DCDF] hover:border-[#147A6E] hover:bg-[#E6F4F2]/40 p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors disabled:opacity-50"
            >
              <Download className="h-5 w-5 text-[#147A6E]" />
              <span className="text-[12.5px] font-semibold text-[#0F766E]">
                {downloadingAgreement ? 'Downloading...' : 'Download Agreement'}
              </span>
            </button>
          </div>
        </div>
      </div>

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
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
