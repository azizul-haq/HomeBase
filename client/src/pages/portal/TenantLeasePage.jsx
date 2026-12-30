import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatDate,
  formatBillingMonth,
  formatMoney,
  formatHumanLabel,
  formatEntityId,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  FileText,
  Home,
  ShieldCheck,
  Gauge,
  Clock,
  Receipt,
  Zap,
  Wallet,
  Download,
  RefreshCw,
  Search,
} from 'lucide-react';

export default function TenantLeasePage() {
  const [leaseData, setLeaseData] = useState(null);
  const [meterReadings, setMeterReadings] = useState([]);
  const [meterSearch, setMeterSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadAgreementPdf = async () => {
    const leaseId = leaseData?.lease?.id;
    if (!leaseId) return;
    let url = null;
    try {
      setDownloadingPdf(true);
      const blob = await api.get(`/agreements/${leaseId}/pdf`, {
        responseType: 'blob',
      });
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
      toast.error(err.message || 'Failed to download Agreement PDF');
    } finally {
      setDownloadingPdf(false);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const loadLease = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [lRes, mRes] = await Promise.all([
        api.get('/portal/lease-details'),
        api.get('/portal/meter-readings'),
      ]);
      setLeaseData(lRes.data || null);
      setMeterReadings(Array.isArray(mRes.data) ? mRes.data : []);
    } catch (err) {
      console.error('Failed to load lease details:', err);
      setLoadError(err.message || 'Could not load lease and utility details');
      toast.error('Could not load lease and utility details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLease();
  }, []);

  const filteredMeters = useMemo(() => {
    const list = Array.isArray(meterReadings) ? meterReadings : [];
    const q = meterSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((mr) =>
      `${formatEntityId('meter', mr.id)} ${formatBillingMonth(mr.billing_month)} ${mr.utility_name || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [meterReadings, meterSearch]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64 rounded-[10px]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-[10px]" />
      </div>
    );
  }

  const lease = leaseData?.lease;
  const deposits = leaseData?.deposits || { security_balance: 0, advance_balance: 0, transactions: [] };
  const utilityBills = leaseData?.utility_bills || [];

  return (
    <div className="space-y-4">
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
            onClick={loadLease}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* Slim Single-Row Active Lease Bar */}
      {lease && (
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 text-[13px]">
            <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2.5 py-0.5 font-mono text-[11.5px] font-bold text-[#0F766E] border border-[#147A6E]/20">
              {formatEntityId('agreement', lease.id)}
            </span>
            <span className="font-bold text-[#0F172A]">
              Flat {lease.unit_no} · {lease.building_name}
            </span>
            <span className="text-[#475569] font-mono text-[11.5px]">
              {formatEntityId('unit', lease.unit_id)}
            </span>
            <StatusBadge status={lease.status} />
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={downloadingPdf}
            onClick={handleDownloadAgreementPdf}
            className="gap-1.5 h-8 rounded-lg border-[#147A6E]/30 text-[#0F766E] hover:bg-[#E6F4F2] shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingPdf ? 'Generating...' : 'Download Agreement PDF'}
          </Button>
        </div>
      )}

      {!lease ? (
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-10 text-center space-y-2">
          <Home className="h-8 w-8 text-[#94A3B8] mx-auto" />
          <h3 className="text-[14px] font-bold text-[#0F172A]">No Active Lease</h3>
          <p className="text-[12px] text-[#475569] max-w-md mx-auto">
            Once property management completes your Move-In assignment, your agreement terms, deposit ledger, and utility readings will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <KpiCard
              label="MONTHLY RENT"
              value={formatMoney(lease.monthly_rent)}
              subtitle={`Due day ${lease.due_day} · +${formatMoney(lease.service_charge)} svc`}
              icon={Receipt}
              accent="teal"
            />
            <KpiCard
              label="SECURITY DEPOSIT"
              value={formatMoney(deposits.security_balance)}
              subtitle="Refundable at move-out"
              icon={ShieldCheck}
              accent="emerald"
            />
            <KpiCard
              label="ADVANCE BALANCE"
              value={formatMoney(deposits.advance_balance)}
              subtitle="Adjusted against monthly bills"
              icon={Wallet}
              accent="blue"
            />
            <KpiCard
              label="LEASE REMAINING"
              value={`${Math.max(0, Number(lease.days_until_expiry || 0))} days`}
              subtitle={`Ends ${formatDate(lease.end_date)}`}
              icon={Clock}
              accent="amber"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Active Lease Terms */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
                <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#147A6E]" /> Agreement Terms
                </h3>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-[12.5px]">
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Agreement ID</span>
                  <span className="font-mono font-semibold text-[#0F766E]">
                    {formatEntityId('agreement', lease.id)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Apartment Unit</span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatEntityId('unit', lease.unit_id)} · Unit {lease.unit_no}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Building &amp; Floor</span>
                  <span className="text-[#0F172A] text-right">
                    {lease.building_name} · {lease.floor_label || `Floor ${lease.floor_no}`}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Unit Specs</span>
                  <span className="text-[#0F172A]">
                    {lease.bedrooms || 2} bed · {lease.bathrooms || 2} bath
                    {lease.area_sqft ? ` · ${lease.area_sqft} sqft` : ''}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Lease Period</span>
                  <span className="text-[#0F172A]">
                    {formatDate(lease.start_date)} → {formatDate(lease.end_date)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Grace Period</span>
                  <span className="text-[#0F172A]">{lease.grace_days || 0} days after due day</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Annual Rent Increment</span>
                  <span className="text-[#0F172A]">{Number(lease.annual_increment_percent || 0)}%</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                  <span className="text-[#475569]">Late Fee Policy</span>
                  <span className="text-[#0F172A]">
                    {lease.late_fee_type === 'NONE'
                      ? 'No late fee'
                      : lease.late_fee_type === 'PERCENT'
                        ? `${Number(lease.late_fee_value || 0)}% of rent`
                        : `${formatMoney(lease.late_fee_value)} flat`}
                  </span>
                </div>
                {lease.building_address && (
                  <div className="sm:col-span-2 pt-1 text-[11.5px] text-[#475569]">
                    Address: <span className="text-[#0F172A]">{lease.building_address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Assigned Utility Tariffs */}
            <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
                <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#147A6E]" /> Assigned Utilities
                </h3>
              </div>
              <div className="p-4 space-y-2.5">
                {utilityBills.length === 0 ? (
                  <p className="text-xs text-[#475569] text-center py-6">
                    No separate utility charges assigned.
                  </p>
                ) : (
                  utilityBills.map((u) => (
                    <div
                      key={u.bill_type_id}
                      className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-[12.5px] font-semibold text-[#0F172A]">{u.name}</p>
                        <p className="text-[10.5px] text-[#475569]">
                          {formatHumanLabel(u.calc)}
                          {Number(u.fixed_service_charge) > 0
                            ? ` · +${formatMoney(u.fixed_service_charge)} fixed`
                            : ''}
                        </p>
                      </div>
                      <span className="font-bold text-[12.5px] text-[#0F766E] tabular-nums whitespace-nowrap">
                        {formatMoney(u.rate)}
                        {u.calc === 'METERED' ? '/unit' : '/mo'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Deposit Ledger */}
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
              <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#147A6E]" /> Deposit Ledger
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Date</th>
                    <th className="px-5 py-2.5">Type</th>
                    <th className="px-5 py-2.5">Transaction</th>
                    <th className="px-5 py-2.5">Note</th>
                    <th className="px-5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAEB]">
                  {deposits.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#475569]">
                        No deposit transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    deposits.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFB]">
                        <td className="px-5 py-3 text-[#475569] tabular-nums">
                          {formatDate(tx.txn_date)}
                        </td>
                        <td className="px-5 py-3 font-medium text-[#0F172A]">
                          {tx.kind === 'ADVANCE_RENT' ? 'Advance Rent' : 'Security Deposit'}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge
                            status={tx.txn === 'RECEIVED' ? 'ACTIVE' : 'PENDING'}
                            label={formatHumanLabel(tx.txn)}
                          />
                        </td>
                        <td className="px-5 py-3 text-[#475569]">{tx.note || '—'}</td>
                        <td className="px-5 py-3 text-right font-bold text-[#0F172A] tabular-nums">
                          {formatMoney(tx.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly Meter Consumption History */}
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-[#147A6E]" /> Monthly Meter Reading History
                </h3>
                <p className="text-[11px] text-[#475569] mt-0.5">
                  Transparent breakdown of your unit&apos;s metered utility consumption and calculated charges.
                </p>
              </div>
              <div className="relative sm:w-[210px] shrink-0">
                <Search className="h-3.5 w-3.5 text-[#475569] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={meterSearch}
                  onChange={(e) => setMeterSearch(e.target.value)}
                  placeholder="Search MTR- or month..."
                  className="h-8 w-full rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder:text-slate-500 outline-none focus:border-[#147A6E]"
                />
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Reading ID</th>
                    <th className="px-5 py-2.5">Billing Month</th>
                    <th className="px-5 py-2.5">Utility</th>
                    <th className="px-5 py-2.5 text-right">Previous</th>
                    <th className="px-5 py-2.5 text-right">Current</th>
                    <th className="px-5 py-2.5 text-right">Consumed</th>
                    <th className="px-5 py-2.5 text-right">Rate</th>
                    <th className="px-5 py-2.5 text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAEB]">
                  {filteredMeters.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-[#475569]">
                        {meterReadings.length === 0
                          ? 'No meter readings recorded for your unit yet.'
                          : 'No meter readings match your search.'}
                      </td>
                    </tr>
                  ) : (
                    filteredMeters.map((mr) => (
                      <tr key={mr.id} className="hover:bg-[#F8FAFB]">
                        <td className="px-5 py-3 font-mono text-[11.5px] font-medium text-slate-700">
                          {formatEntityId('meter', mr.id)}
                        </td>
                        <td className="px-5 py-3 font-medium text-[#0F172A]">
                          {formatBillingMonth(mr.billing_month)}
                        </td>
                        <td className="px-5 py-3 text-[#334155]">{mr.utility_name}</td>
                        <td className="px-5 py-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(mr.previous_reading || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-[#0F172A] tabular-nums">
                          {Number(mr.current_reading || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-[#0F766E] tabular-nums">
                          {Number(mr.units_consumed || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right text-[#334155] tabular-nums">
                          <div className="font-medium text-[#0F172A]">
                            {formatMoney(mr.rate)}/unit
                          </div>
                          {Number(mr.fixed_service_charge || 0) > 0 && (
                            <div className="text-[10.5px] font-medium text-[#475569]">
                              + {formatMoney(mr.fixed_service_charge)} fixed
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-bold text-[#0F172A] tabular-nums">
                          {formatMoney(mr.calculated_cost)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden p-4 space-y-3">
              {filteredMeters.length === 0 ? (
                <p className="text-xs text-[#475569] text-center py-6">
                  {meterReadings.length === 0
                    ? 'No meter readings recorded for your unit yet.'
                    : 'No meter readings match your search.'}
                </p>
              ) : (
                filteredMeters.map((mr) => (
                  <div
                    key={mr.id}
                    className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3.5 space-y-2 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-[#0F766E] font-semibold">
                          {formatEntityId('meter', mr.id)}
                        </span>
                        <h4 className="font-bold text-[#0F172A]">
                          {mr.utility_name} · {formatBillingMonth(mr.billing_month)}
                        </h4>
                      </div>
                      <span className="font-bold text-[#0F172A] tabular-nums">
                        {formatMoney(mr.calculated_cost)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] border-t border-[#E5EAEB] pt-2">
                      <span>
                        {Number(mr.previous_reading || 0).toFixed(1)} → {Number(mr.current_reading || 0).toFixed(1)}
                      </span>
                      <span className="font-semibold text-[#0F766E]">
                        {Number(mr.units_consumed || 0).toFixed(1)} units × {formatMoney(mr.rate)}
                        {Number(mr.fixed_service_charge || 0) > 0
                          ? ` + ${formatMoney(mr.fixed_service_charge)} fixed`
                          : ''}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
