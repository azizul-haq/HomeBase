import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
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
  formatMoney,
  formatPaymentMethod,
  formatEntityId,
} from '@/lib/utils';
import {
  Home,
  Receipt,
  AlertTriangle,
  Pin,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  Bell,
  Wrench,
  Calendar,
  FileText,
} from 'lucide-react';

export default function TenantDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/portal/dashboard');
      setData(res.data || null);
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
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-[10px]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-[10px]" />
      </div>
    );
  }

  const tenant = data?.tenant || {};
  const lease = data?.lease || null;
  const financials = data?.financials || {};
  const unpaidInvoices = Array.isArray(data?.unpaid_invoices) ? data.unpaid_invoices : [];
  const recentPayments = Array.isArray(data?.recent_payments) ? data.recent_payments : [];
  const notices = Array.isArray(data?.notices) ? data.notices : [];
  const openMaint = Number(data?.open_maintenance_count || 0);
  const openComp = Number(data?.open_complaints_count || 0);

  const totalDue = Number(financials.total_outstanding_dues || 0);
  const hasDues = totalDue > 0;
  const securityBalance = Number(financials.security_balance || 0);
  const advanceBalance = Number(financials.advance_balance || 0);
  const totalDepositHeld = securityBalance + advanceBalance;

  const nextDueDate = financials.next_due_date || null;
  const daysToDue = nextDueDate
    ? Math.ceil((new Date(nextDueDate) - new Date(new Date().toISOString().slice(0, 10))) / 86400000)
    : null;

  return (
    <div className="space-y-4">
      {/* Executive Teal Welcome Strip */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[20px] font-bold text-[#0F172A]">
              Welcome back, {tenant.full_name || 'Resident'}
            </h1>
            {tenant.nid_verified && (
              <StatusBadge status="ACTIVE" label="Verified Resident" />
            )}
          </div>
          <p className="text-[12.5px] text-[#64748B] mt-0.5">
            {lease ? (
              <>
                {formatEntityId('unit', lease.unit_id)} · Unit {lease.unit_no}, {lease.building_name}
                {data?.workspace_name ? ` · ${data.workspace_name}` : ''}
              </>
            ) : (
              'No active lease contract is linked to your account yet.'
            )}
          </p>
          {nextDueDate && hasDues && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              <Calendar className="h-3 w-3" />
              {daysToDue !== null && daysToDue < 0
                ? `Overdue by ${Math.abs(daysToDue)} day(s) · Due ${formatDate(nextDueDate)}`
                : daysToDue === 0
                  ? `Rent due today (${formatDate(nextDueDate)})`
                  : `Next due ${formatDate(nextDueDate)} (in ${daysToDue} day${daysToDue === 1 ? '' : 's'})`}
            </div>
          )}
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
          >
            <Link to="/portal/invoices">
              <CreditCard className="h-4 w-4" /> {hasDues ? 'Pay Now' : 'Bills & Receipts'}
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 border-[#D4DCDF] text-[#0F766E] hover:bg-[#E6F4F2]"
          >
            <Link to="/portal/service-desk">
              <Wrench className="h-3.5 w-3.5" /> Request Repair
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 Resident KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="OUTSTANDING DUES"
          value={formatMoney(totalDue)}
          subtitle={
            hasDues
              ? `${unpaidInvoices.length} unpaid invoice(s)`
              : 'All dues cleared'
          }
          icon={AlertTriangle}
          accent={hasDues ? 'red' : 'emerald'}
        />
        <KpiCard
          label="MONTHLY RENT"
          value={formatMoney(lease?.monthly_rent || 0)}
          subtitle={lease ? `Due day ${lease.due_day || 10} each month` : 'No active lease'}
          icon={Receipt}
          accent="teal"
        />
        <KpiCard
          label="DEPOSIT HELD"
          value={formatMoney(totalDepositHeld)}
          subtitle={`Security ${formatMoney(securityBalance)} · Advance ${formatMoney(advanceBalance)}`}
          icon={ShieldCheck}
          accent="blue"
        />
        <KpiCard
          label="ACTIVE TICKETS"
          value={openMaint + openComp}
          subtitle={`${openMaint} repair(s) · ${openComp} complaint(s) open`}
          icon={Wrench}
          accent={openMaint + openComp > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Outstanding Dues or All Clear Banner */}
      {!lease ? (
        <div className="rounded-[10px] border border-amber-300 bg-amber-50 p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <h4 className="text-[13px] font-semibold text-amber-900">No Active Lease Contract</h4>
            <p className="text-[11.5px] text-amber-800/80">
              Your account is verified, but you are not assigned to an active apartment lease yet. Please contact management.
            </p>
          </div>
        </div>
      ) : hasDues ? (
        <div className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10.5px] font-bold text-[#D63333] uppercase tracking-[0.7px] flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" /> Balance Ready to Pay
            </span>
            <p className="text-[26px] font-extrabold text-[#B91C1C] tabular-nums leading-tight">
              {formatMoney(totalDue)}
            </p>
            <p className="text-[12px] text-[#7F1D1D]">
              {financials.unpaid_invoices_count} pending invoice(s)
              {nextDueDate ? ` · earliest due ${formatDate(nextDueDate)}` : ''}.
            </p>
          </div>
          <Button
            asChild
            className="bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold gap-1.5 self-start sm:self-auto"
          >
            <Link to="/portal/invoices">
              <CreditCard className="h-4 w-4" /> Pay Now (bKash / Nagad)
            </Link>
          </Button>
        </div>
      ) : (
        <div className="rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-[#059669] shrink-0" />
          <div>
            <h4 className="text-[13px] font-semibold text-[#065F46]">All Invoices Paid</h4>
            <p className="text-[11.5px] text-[#047857]">
              You have zero outstanding dues. Thank you for paying on time!
            </p>
          </div>
        </div>
      )}

      {/* 3-Column Overview Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Active Lease Summary */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
            <h3 className="text-[13.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Home className="h-4 w-4 text-[#147A6E]" /> Active Lease Terms
            </h3>
            {lease && (
              <Link to="/portal/lease" className="text-[11px] font-semibold text-[#0F766E] hover:underline">
                Details →
              </Link>
            )}
          </div>
          <div className="p-5 space-y-2.5 text-[12px] flex-1">
            {lease ? (
              <>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#64748B]">Agreement ID</span>
                  <span className="font-mono font-semibold text-[#0F766E]">
                    {formatEntityId('agreement', lease.id)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#64748B]">Apartment</span>
                  <span className="font-semibold text-[#0F172A] text-right">
                    {formatEntityId('unit', lease.unit_id)} · Unit {lease.unit_no}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#64748B]">Building</span>
                  <span className="text-[#0F172A] text-right">{lease.building_name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#64748B]">Period</span>
                  <span className="text-[#0F172A]">
                    {formatDate(lease.start_date)} → {formatDate(lease.end_date)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#64748B]">Days Remaining</span>
                  <span className="font-semibold text-amber-700">
                    {Math.max(0, Number(lease.days_until_expiry || 0))} days
                  </span>
                </div>
              </>
            ) : (
              <p className="text-[#64748B] text-center py-6">No active lease terms available.</p>
            )}
          </div>
        </div>

        {/* Service Desk & Profile Quick Summary */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
            <h3 className="text-[13.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#147A6E]" /> Quick Shortcuts
            </h3>
          </div>
          <div className="p-4 space-y-2.5 flex-1">
            <Link
              to="/portal/lease"
              className="flex items-center justify-between rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2]/50 hover:border-[#147A6E]/30 px-3.5 py-2.5 transition-colors"
            >
              <div>
                <p className="text-[12.5px] font-semibold text-[#0F172A]">My Lease &amp; Meter Readings</p>
                <p className="text-[11px] text-[#64748B]">Deposit ledger &amp; monthly utility usage</p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#147A6E] shrink-0" />
            </Link>
            <Link
              to="/portal/service-desk"
              className="flex items-center justify-between rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2]/50 hover:border-[#147A6E]/30 px-3.5 py-2.5 transition-colors"
            >
              <div>
                <p className="text-[12.5px] font-semibold text-[#0F172A]">Service Desk</p>
                <p className="text-[11px] text-[#64748B]">
                  {openMaint + openComp > 0
                    ? `${openMaint} repair & ${openComp} complaint open`
                    : 'No open requests right now'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#147A6E] shrink-0" />
            </Link>
            <Link
              to="/portal/profile"
              className="flex items-center justify-between rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2]/50 hover:border-[#147A6E]/30 px-3.5 py-2.5 transition-colors"
            >
              <div>
                <p className="text-[12.5px] font-semibold text-[#0F172A]">My Profile</p>
                <p className="text-[11px] text-[#64748B]">Update phone &amp; emergency contact</p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#147A6E] shrink-0" />
            </Link>
          </div>
        </div>

        {/* Notice Board (Clickable Notice Reader) */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
            <h3 className="text-[13.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" /> Notice Board
            </h3>
          </div>
          <div className="p-4 space-y-2 flex-1">
            {notices.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">No announcements at this time.</p>
            ) : (
              notices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="w-full text-left p-3 rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2]/40 hover:border-[#147A6E]/30 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[12px] flex items-center gap-1 text-[#0F172A] truncate">
                      {n.is_pinned && <Pin className="h-3 w-3 text-[#147A6E] shrink-0" />}
                      <span className="font-mono text-[10px] text-[#0F766E] shrink-0">
                        {formatEntityId('notice', n.id)}
                      </span>
                      <span className="truncate">{n.title}</span>
                    </span>
                    <span className="text-[10px] text-[#64748B] whitespace-nowrap">
                      {formatDate(n.publish_on)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] line-clamp-2">{n.body}</p>
                  <span className="text-[10.5px] font-semibold text-[#0F766E] block pt-0.5">
                    Read full notice →
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Payments */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
          <h3 className="text-[13.5px] font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#147A6E]" /> Recent Payment Receipts
          </h3>
          <Link
            to="/portal/invoices"
            className="text-[11.5px] font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="px-5 py-2">
          {recentPayments.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-6">No payment history recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E5EAEB] text-[12px]">
              {recentPayments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0F172A] flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[#0F766E]">{p.receipt_no}</span>
                      <StatusBadge status="ACTIVE" label={formatPaymentMethod(p.method)} />
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Paid {formatDate(p.paid_on)} · Invoice {p.invoice_no}
                    </p>
                  </div>
                  <span className="font-bold text-[13.5px] text-[#059669] tabular-nums">
                    +{formatMoney(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Notice Reader Modal */}
      <Dialog open={Boolean(selectedNotice)} onOpenChange={(open) => !open && setSelectedNotice(null)}>
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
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

          <DialogFooter className="px-6 py-3.5 border-t border-[#E5EAEB]">
            <Button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
