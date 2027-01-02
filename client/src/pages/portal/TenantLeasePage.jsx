import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
  Home,
  ShieldCheck,
  Clock,
  Receipt,
  Zap,
  Download,
  RefreshCw,
  Search,
  Loader2,
} from 'lucide-react';

export default function TenantLeasePage() {
  const { isBn } = useWorkspaceLang();
  const [leaseData, setLeaseData] = useState(null);
  const [meterReadings, setMeterReadings] = useState([]);
  const [activeTab, setActiveTab] = useState('lease');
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
      toast.success(isBn ? 'চুক্তিপত্র PDF ডাউনলোড হয়েছে' : 'Agreement PDF downloaded');
    } catch (err) {
      toast.error(err.message || (isBn ? 'চুক্তিপত্র ডাউনলোড করা যায়নি' : 'Failed to download Agreement PDF'));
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
      const msg =
        err.message ||
        (isBn ? 'চুক্তি ও মিটারের তথ্য লোড করা যায়নি' : 'Could not load lease and meter details');
      setLoadError(msg);
      toast.error(msg);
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

  const utilityBills = useMemo(
    () => (Array.isArray(leaseData?.utility_bills) ? leaseData.utility_bills : []),
    [leaseData?.utility_bills]
  );

  const fixedUtilitiesTotal = useMemo(() => {
    return utilityBills.reduce((sum, u) => {
      if (u.calc === 'METERED') return sum + Number(u.fixed_service_charge || 0);
      return sum + Number(u.rate || 0) + Number(u.fixed_service_charge || 0);
    }, 0);
  }, [utilityBills]);

  const hasMeteredUtility = useMemo(
    () => utilityBills.some((u) => u.calc === 'METERED'),
    [utilityBills]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const lease = leaseData?.lease;
  const deposits = leaseData?.deposits || {
    security_balance: 0,
    advance_balance: 0,
    transactions: [],
  };
  const daysRemaining = Math.max(0, Number(lease?.days_until_expiry || 0));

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
            onClick={loadLease}
            className="h-8 border-rose-300 bg-white text-rose-800 hover:bg-rose-100 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
          </Button>
        </div>
      )}

      {/* Slim Borderless Header Row */}
      {lease && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="font-mono text-[13px] font-bold text-[#0D1828] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1">
              {formatEntityId('agreement', lease.id)}
            </span>
            <StatusBadge status={lease.status} />
            <span className="text-[13px] text-[#687282] truncate">
              {formatDate(lease.start_date)} – {formatDate(lease.end_date)}
            </span>
          </div>

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadAgreementPdf}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13px] font-semibold transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap"
          >
            {downloadingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5EEAD4]" />
            ) : (
              <Download className="h-3.5 w-3.5 text-[#5EEAD4]" />
            )}
            {downloadingPdf
              ? isBn
                ? 'ডাউনলোড হচ্ছে...'
                : 'Generating...'
              : isBn
                ? 'চুক্তিপত্র PDF'
                : 'Agreement PDF'}
          </button>
        </section>
      )}

      {!lease ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-10 text-center space-y-2">
          <Home className="h-8 w-8 text-[#687282] mx-auto" />
          <h3 className="text-[15px] font-semibold text-[#0D1828]">
            {isBn ? 'কোনো সক্রিয় চুক্তি নেই' : 'No Active Lease'}
          </h3>
          <p className="text-[13px] text-[#687282] max-w-md mx-auto">
            {isBn
              ? 'ভবন কর্তৃপক্ষ ফ্ল্যাট বরাদ্দ করলে আপনার চুক্তির শর্ত, জামানত ও মিটারের হিসাব এখানে দেখা যাবে।'
              : 'Once property management assigns your flat, your lease terms, deposits, and meter readings will appear here.'}
          </p>
        </div>
      ) : (
        <>
          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <KpiCard
              label={isBn ? 'মাসিক ভাড়া' : 'MONTHLY RENT'}
              value={formatMoney(lease.monthly_rent)}
              subtitle={
                isBn
                  ? `প্রতি মাসের ${lease.due_day} তারিখ${Number(lease.service_charge) > 0 ? ` · +${formatMoney(lease.service_charge)} সার্ভিস` : ''}`
                  : `Due day ${lease.due_day}${Number(lease.service_charge) > 0 ? ` · +${formatMoney(lease.service_charge)} svc` : ''}`
              }
              icon={Receipt}
              accent="teal"
            />
            <KpiCard
              label={isBn ? 'সিকিউরিটি জামানত' : 'SECURITY DEPOSIT'}
              value={formatMoney(deposits.security_balance)}
              subtitle={
                Number(deposits.advance_balance) > 0
                  ? isBn
                    ? `অগ্রিম জমা ${formatMoney(deposits.advance_balance)}`
                    : `Advance ${formatMoney(deposits.advance_balance)}`
                  : isBn
                    ? 'বাসা ছাড়ার সময় ফেরতযোগ্য'
                    : 'Refundable at move-out'
              }
              icon={ShieldCheck}
              accent="slate"
            />
            <KpiCard
              label={isBn ? 'মাসিক ইউটিলিটি' : 'FIXED UTILITIES'}
              value={formatMoney(fixedUtilitiesTotal)}
              subtitle={
                hasMeteredUtility
                  ? isBn
                    ? 'প্রতি মাসে + মিটার বিল'
                    : 'Per month + metered usage'
                  : isBn
                    ? 'প্রতি মাসের ফিক্সড বিল'
                    : 'Fixed monthly charges'
              }
              icon={Zap}
              accent="slate"
            />
            <KpiCard
              label={isBn ? 'চুক্তির মেয়াদ বাকি' : 'LEASE REMAINING'}
              value={isBn ? `${daysRemaining} দিন` : `${daysRemaining} days`}
              subtitle={
                isBn
                  ? `শেষ ${formatDate(lease.end_date)}`
                  : `Ends ${formatDate(lease.end_date)}`
              }
              icon={Clock}
              accent={daysRemaining <= 60 ? 'amber' : 'slate'}
            />
          </div>

          {/* 2 Clean Workspace Tabs */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'lease'}
                onClick={() => setActiveTab('lease')}
                className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'lease'
                    ? 'text-[#0D1828]'
                    : 'text-[#687282] hover:text-[#0D1828]'
                }`}
              >
                {isBn ? 'চুক্তি ও জামানত' : 'Lease & Deposits'}
                {activeTab === 'lease' && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'meters'}
                onClick={() => setActiveTab('meters')}
                className={`relative inline-flex items-center gap-2 px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'meters'
                    ? 'text-[#0D1828]'
                    : 'text-[#687282] hover:text-[#0D1828]'
                }`}
              >
                <span>{isBn ? 'মিটার রিডিং' : 'Meter Readings'}</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#F1F5F9] text-[#475565] text-[11px] font-bold tabular-nums">
                  {meterReadings.length}
                </span>
                {activeTab === 'meters' && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
                )}
              </button>
            </div>
          </div>

          {activeTab === 'lease' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Agreement Terms */}
                <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
                    <h3 className="text-[15px] font-semibold text-[#0D1828]">
                      {isBn ? 'চুক্তির শর্তাবলি' : 'Agreement Terms'}
                    </h3>
                  </div>
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-[13.5px]">
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'ফ্ল্যাট' : 'Flat'}</span>
                      <span className="font-semibold text-[#0D1828] text-right">
                        {isBn ? `ফ্ল্যাট ${lease.unit_no}` : `Flat ${lease.unit_no}`}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'ভবন ও তলা' : 'Building & Floor'}</span>
                      <span className="font-medium text-[#0D1828] text-right">
                        {lease.building_name} · {lease.floor_label || `Floor ${lease.floor_no}`}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'ফ্ল্যাটের বিবরণ' : 'Flat Specs'}</span>
                      <span className="text-[#0D1828] text-right">
                        {lease.bedrooms || 2} {isBn ? 'বেড' : 'bed'} · {lease.bathrooms || 2}{' '}
                        {isBn ? 'বাথ' : 'bath'}
                        {lease.area_sqft ? ` · ${lease.area_sqft} sqft` : ''}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'চুক্তির মেয়াদ' : 'Lease Period'}</span>
                      <span className="text-[#0D1828] text-right">
                        {formatDate(lease.start_date)} – {formatDate(lease.end_date)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'গ্রেস পিরিয়ড' : 'Grace Period'}</span>
                      <span className="text-[#0D1828] text-right">
                        {isBn
                          ? `নির্ধারিত তারিখের পর ${lease.grace_days || 0} দিন`
                          : `${lease.grace_days || 0} days after due day`}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'বার্ষিক ভাড়া বৃদ্ধি' : 'Annual Increment'}</span>
                      <span className="text-[#0D1828] text-right tabular-nums">
                        {Number(lease.annual_increment_percent || 0)}%
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                      <span className="text-[#687282]">{isBn ? 'বিলম্ব ফি' : 'Late Fee Policy'}</span>
                      <span className="text-[#0D1828] text-right">
                        {lease.late_fee_type === 'NONE'
                          ? isBn
                            ? 'কোনো বিলম্ব ফি নেই'
                            : 'No late fee'
                          : lease.late_fee_type === 'PERCENT'
                            ? isBn
                              ? `ভাড়ার ${Number(lease.late_fee_value || 0)}%`
                              : `${Number(lease.late_fee_value || 0)}% of rent`
                            : isBn
                              ? `${formatMoney(lease.late_fee_value)} ফিক্সড`
                              : `${formatMoney(lease.late_fee_value)} flat`}
                      </span>
                    </div>
                    {lease.building_address && (
                      <div className="flex justify-between gap-3 py-1.5 border-b border-[#E2E8F0]">
                        <span className="text-[#687282] shrink-0">{isBn ? 'ঠিকানা' : 'Address'}</span>
                        <span className="text-[#0D1828] text-right truncate">
                          {lease.building_address}
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Utility Rates */}
                <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-[#0D1828]">
                      {isBn ? 'ইউটিলিটি রেট' : 'Utility Rates'}
                    </h3>
                    <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[#F1F5F9] text-[#334153] border border-[#E2E8F0] text-[11px] font-bold tabular-nums">
                      {utilityBills.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E2E8F0]">
                    {utilityBills.length === 0 ? (
                      <p className="text-[13px] text-[#687282] text-center py-8 px-5">
                        {isBn
                          ? 'কোনো আলাদা ইউটিলিটি চার্জ যুক্ত নেই।'
                          : 'No separate utility charges assigned.'}
                      </p>
                    ) : (
                      utilityBills.map((u) => (
                        <div
                          key={u.bill_type_id}
                          className="px-5 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#0D1828] truncate">
                              {u.name}
                            </p>
                            <p className="text-[12px] text-[#687282]">
                              {formatHumanLabel(u.calc)}
                              {Number(u.fixed_service_charge) > 0
                                ? ` · +${formatMoney(u.fixed_service_charge)} ${isBn ? 'ফিক্সড' : 'fixed'}`
                                : ''}
                            </p>
                          </div>
                          <span className="font-semibold text-[13.5px] text-[#0D1828] tabular-nums whitespace-nowrap">
                            {formatMoney(u.rate)}
                            {u.calc === 'METERED'
                              ? isBn
                                ? '/ইউনিট'
                                : '/unit'
                              : isBn
                                ? '/মাস'
                                : '/mo'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              {/* Deposit History */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
                  <h3 className="text-[15px] font-semibold text-[#0D1828]">
                    {isBn ? 'জামানতের লেনদেন' : 'Deposit History'}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13.5px]">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                        <th className="px-5 py-3">{isBn ? 'তারিখ' : 'Date'}</th>
                        <th className="px-5 py-3">{isBn ? 'ধরন' : 'Type'}</th>
                        <th className="px-5 py-3">{isBn ? 'অবস্থা' : 'Status'}</th>
                        <th className="px-5 py-3">{isBn ? 'মন্তব্য' : 'Note'}</th>
                        <th className="px-5 py-3 text-right">{isBn ? 'পরিমাণ' : 'Amount'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {deposits.transactions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-[#687282]">
                            {isBn
                              ? 'এখনো কোনো জামানতের লেনদেন নেই।'
                              : 'No deposit transactions recorded yet.'}
                          </td>
                        </tr>
                      ) : (
                        deposits.transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors">
                            <td className="px-5 py-3 text-[#475565] tabular-nums whitespace-nowrap">
                              {formatDate(tx.txn_date)}
                            </td>
                            <td className="px-5 py-3 font-medium text-[#0D1828] whitespace-nowrap">
                              {tx.kind === 'ADVANCE_RENT'
                                ? isBn
                                  ? 'অগ্রিম ভাড়া'
                                  : 'Advance Rent'
                                : isBn
                                  ? 'সিকিউরিটি জামানত'
                                  : 'Security Deposit'}
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">
                              <StatusBadge
                                status={tx.txn === 'RECEIVED' ? 'ACTIVE' : 'PENDING'}
                                label={formatHumanLabel(tx.txn)}
                              />
                            </td>
                            <td className="px-5 py-3 text-[#475565]">{tx.note || '—'}</td>
                            <td className="px-5 py-3 text-right font-semibold text-[#0D1828] tabular-nums whitespace-nowrap">
                              {formatMoney(tx.amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : (
            /* Tab 2: Monthly Meter Readings */
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h3 className="text-[15px] font-semibold text-[#0D1828]">
                  {isBn ? 'মাসিক মিটার রিডিং' : 'Monthly Meter Readings'}
                </h3>
                <div className="relative sm:w-[220px] shrink-0">
                  <Search className="h-3.5 w-3.5 text-[#687282] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={meterSearch}
                    onChange={(e) => setMeterSearch(e.target.value)}
                    placeholder={isBn ? 'মাস বা ইউটিলিটি খুঁজুন...' : 'Search month or utility...'}
                    className="h-9 w-full rounded-xl border border-[#CBD5E1] bg-white pl-8 pr-3 text-[13px] text-[#0D1828] placeholder:text-[#687282] outline-none focus:border-[#123B36]"
                  />
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13.5px]">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                      <th className="px-5 py-3">{isBn ? 'মাস' : 'Month'}</th>
                      <th className="px-4 py-3">{isBn ? 'ইউটিলিটি' : 'Utility'}</th>
                      <th className="px-4 py-3 text-right">{isBn ? 'পূর্ববর্তী' : 'Previous'}</th>
                      <th className="px-4 py-3 text-right">{isBn ? 'বর্তমান' : 'Current'}</th>
                      <th className="px-4 py-3 text-right">{isBn ? 'ব্যবহৃত' : 'Used'}</th>
                      <th className="px-4 py-3 text-right">{isBn ? 'রেট' : 'Rate'}</th>
                      <th className="px-5 py-3 text-right">{isBn ? 'মোট বিল' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredMeters.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-[#687282]">
                          {meterReadings.length === 0
                            ? isBn
                              ? 'আপনার ফ্ল্যাটের জন্য এখনো কোনো মিটার রিডিং নেই।'
                              : 'No meter readings recorded for your flat yet.'
                            : isBn
                              ? 'আপনার খোঁজের সাথে কোনো রিডিং মেলেনি।'
                              : 'No meter readings match your search.'}
                        </td>
                      </tr>
                    ) : (
                      filteredMeters.map((mr) => (
                        <tr key={mr.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="px-5 py-3 whitespace-nowrap">
                            <div className="font-semibold text-[#0D1828]">
                              {formatBillingMonth(mr.billing_month)}
                            </div>
                            <div className="font-mono text-[11.5px] text-[#687282]">
                              {formatEntityId('meter', mr.id)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#334153] font-medium whitespace-nowrap">
                            {mr.utility_name}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#475565] tabular-nums whitespace-nowrap">
                            {Number(mr.previous_reading || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0D1828] tabular-nums whitespace-nowrap">
                            {Number(mr.current_reading || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#0D1828] tabular-nums whitespace-nowrap">
                            {Number(mr.units_consumed || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right text-[#475565] tabular-nums whitespace-nowrap">
                            <div className="font-medium text-[#0D1828]">
                              {formatMoney(mr.rate)}
                              {isBn ? '/ইউনিট' : '/unit'}
                            </div>
                            {Number(mr.fixed_service_charge || 0) > 0 && (
                              <div className="text-[11.5px] text-[#687282]">
                                + {formatMoney(mr.fixed_service_charge)} {isBn ? 'ফিক্সড' : 'fixed'}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-[#0D1828] tabular-nums whitespace-nowrap">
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
                  <p className="text-[13px] text-[#687282] text-center py-6">
                    {meterReadings.length === 0
                      ? isBn
                        ? 'এখনো কোনো মিটার রিডিং নেই।'
                        : 'No meter readings recorded yet.'
                      : isBn
                        ? 'কোনো রিডিং মেলেনি।'
                        : 'No meter readings match your search.'}
                  </p>
                ) : (
                  filteredMeters.map((mr) => (
                    <div
                      key={mr.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2 text-[13px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-[#0D1828]">
                            {formatBillingMonth(mr.billing_month)} · {mr.utility_name}
                          </h4>
                          <span className="font-mono text-[11.5px] text-[#687282]">
                            {formatEntityId('meter', mr.id)}
                          </span>
                        </div>
                        <span className="font-bold text-[#0D1828] tabular-nums">
                          {formatMoney(mr.calculated_cost)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#475565] border-t border-[#E2E8F0] pt-2">
                        <span className="font-mono">
                          {Number(mr.previous_reading || 0).toFixed(1)} →{' '}
                          {Number(mr.current_reading || 0).toFixed(1)}
                        </span>
                        <span className="font-semibold text-[#0D1828]">
                          {Number(mr.units_consumed || 0).toFixed(1)} {isBn ? 'ইউনিট' : 'units'} ×{' '}
                          {formatMoney(mr.rate)}
                          {Number(mr.fixed_service_charge || 0) > 0
                            ? ` + ${formatMoney(mr.fixed_service_charge)}`
                            : ''}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
