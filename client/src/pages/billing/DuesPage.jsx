import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import BillingSubNav from '@/components/billing/BillingSubNav';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Clock,
  RefreshCw,
  Zap,
  Eye,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  CreditCard,
  Phone,
  MessageCircle,
} from 'lucide-react';

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash', labelBn: 'নগদ (Cash)' },
  { value: 'BKASH', label: 'bKash', labelBn: 'বিকাশ' },
  { value: 'NAGAD', label: 'Nagad', labelBn: 'নগদ' },
  { value: 'BANK', label: 'Bank', labelBn: 'ব্যাংক' },
];

function buildWhatsAppReminderUrl(phone, inv, isBn) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  let normalized = digits;
  if (digits.startsWith('01') && digits.length === 11) normalized = `88${digits}`;
  else if (digits.startsWith('1') && digits.length === 10) normalized = `880${digits}`;
  const amountStr = formatMoney(inv.due_amount);
  const text = isBn
    ? `আসসালামু আলাইকুম ${inv.tenant_name}, ফ্ল্যাট ${inv.unit_no} (${inv.building_name})-এর বিল (${inv.invoice_no}) বাবদ ${amountStr} বকেয়া রয়েছে। অনুগ্রহ করে সুবিধামতো পরিশোধ করবেন। ধন্যবাদ।`
    : `Assalamu Alaikum ${inv.tenant_name}, this is a reminder that ${amountStr} is due for Flat ${inv.unit_no} (${inv.building_name}, Bill ${inv.invoice_no}). Please let us know once paid. Thank you.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export default function DuesPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const canCollectPayment = user?.role === 'OWNER' || hasPermission('payment.collect');

  const [duesData, setDuesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBuilding, setSelectedBuilding] = useState(
    scopeBuildingId !== 'ALL' ? scopeBuildingId : ''
  );

  useEffect(() => {
    setSelectedBuilding(scopeBuildingId !== 'ALL' ? scopeBuildingId : '');
    setPage(1);
  }, [scopeBuildingId]);

  const [searchTerm, setSearchTerm] = useState('');
  const [agingFilter, setAgingFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [runningJob, setRunningJob] = useState(false);

  // Waive late fee modal
  const [waiveModalOpen, setWaiveModalOpen] = useState(false);
  const [waivingInvoice, setWaivingInvoice] = useState(null);
  const [waiveReason, setWaiveReason] = useState('');
  const [waiving, setWaiving] = useState(false);

  // Quick Collect Payment modal
  const [collectInvoice, setCollectInvoice] = useState(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState('CASH');
  const [collectRef, setCollectRef] = useState('');
  const [collectNote, setCollectNote] = useState('');
  const [collecting, setCollecting] = useState(false);

  const fetchDues = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedBuilding) params.building_id = selectedBuilding;

      const res = await api.get('/invoices/dues', { params });
      setDuesData(res.data?.data || res.data || null);
    } catch (err) {
      console.error('Failed to load dues report:', err);
      toast.error(isBn ? 'বকেয়া তালিকা লোড করা যায়নি' : 'Failed to load due list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDues();
  }, [selectedBuilding]);

  const handleRunLateFeeJob = async () => {
    try {
      setRunningJob(true);
      const res = await api.post('/invoices/late-fees/run');
      toast.success(
        res.data?.message || (isBn ? 'বিলম্ব ফি হিসাব সম্পন্ন হয়েছে' : 'Late fees updated')
      );
      fetchDues();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isBn ? 'বিলম্ব ফি হিসাব করা যায়নি' : 'Failed to update late fees')
      );
    } finally {
      setRunningJob(false);
    }
  };

  const handleWaiveSubmit = async (e) => {
    e.preventDefault();
    if (!waivingInvoice) return;

    try {
      setWaiving(true);
      await api.post(`/invoices/${waivingInvoice.id}/waive-late-fee`, {
        reason: waiveReason.trim() || 'Owner waiver',
      });
      toast.success(
        isBn
          ? `${waivingInvoice.invoice_no} বিলের বিলম্ব ফি মওকুফ করা হয়েছে`
          : `Waived late fee on ${waivingInvoice.invoice_no}`
      );
      setWaiveModalOpen(false);
      setWaivingInvoice(null);
      setWaiveReason('');
      fetchDues();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isBn ? 'বিলম্ব ফি মওকুফ করা যায়নি' : 'Failed to waive late fee')
      );
    } finally {
      setWaiving(false);
    }
  };

  const openCollectModal = (inv) => {
    setCollectInvoice(inv);
    setCollectAmount(String(inv.due_amount || ''));
    setCollectMethod('CASH');
    setCollectRef('');
    setCollectNote('');
  };

  const handleQuickCollect = async (e) => {
    e.preventDefault();
    if (!collectInvoice) return;
    const numericAmount = Number(collectAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error(isBn ? 'সঠিক টাকার পরিমাণ লিখুন।' : 'Please enter a valid payment amount.');
      return;
    }
    if (numericAmount > Number(collectInvoice.due_amount) + 0.01) {
      toast.error(
        isBn
          ? 'বকেয়ার চেয়ে বেশি টাকা নেওয়া যাবে না।'
          : 'Amount cannot exceed the remaining due balance.'
      );
      return;
    }

    try {
      setCollecting(true);
      await api.post('/payments', {
        invoice_id: Number(collectInvoice.id),
        amount: numericAmount,
        method: collectMethod,
        reference_no: collectRef.trim() || undefined,
        note: collectNote.trim() || undefined,
      });
      toast.success(
        isBn
          ? `ফ্ল্যাট ${collectInvoice.unit_no} থেকে ${formatMoney(numericAmount)} আদায় হয়েছে।`
          : `Collected ${formatMoney(numericAmount)} from Flat ${collectInvoice.unit_no}.`
      );
      setCollectInvoice(null);
      fetchDues();
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          (isBn ? 'পেমেন্ট সেভ করা যায়নি।' : 'Failed to record payment.')
      );
    } finally {
      setCollecting(false);
    }
  };

  const summary = duesData?.summary || {
    total_outstanding: 0,
    current: 0,
    bucket_1_30: 0,
    bucket_31_60: 0,
    bucket_61_90: 0,
    bucket_90_plus: 0,
  };

  const allInvoices = duesData?.invoices || [];

  const filteredInvoices = useMemo(() => {
    return allInvoices.filter((inv) => {
      const days = Number(inv.overdue_days || 0);
      if (agingFilter === 'CURRENT' && days > 0) return false;
      if (agingFilter === '1_30' && (days < 1 || days > 30)) return false;
      if (agingFilter === '31_60' && (days < 31 || days > 60)) return false;
      if (agingFilter === '60_PLUS' && days <= 60) return false;
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        String(inv.invoice_no || '').toLowerCase().includes(q) ||
        String(inv.tenant_name || '').toLowerCase().includes(q) ||
        String(inv.unit_no || '').toLowerCase().includes(q) ||
        String(inv.building_name || '').toLowerCase().includes(q)
      );
    });
  }, [allInvoices, agingFilter, searchTerm]);

  if (loading && !duesData) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const pagedInvoices = filteredInvoices.slice((page - 1) * pageSize, page * pageSize);

  const agingTabs = [
    {
      key: 'ALL',
      label: isBn ? 'সব বকেয়া' : 'All Dues',
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'CURRENT',
      label: isBn ? 'সময় বাকি' : 'Not Due Yet',
      dot: 'bg-teal-500',
      activeCls: 'bg-teal-600 text-white border-teal-600',
    },
    {
      key: '1_30',
      label: isBn ? '১–৩০ দিন' : '1–30d Overdue',
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
    {
      key: '31_60',
      label: isBn ? '৩১–৬০ দিন' : '31–60d',
      dot: 'bg-orange-500',
      activeCls: 'bg-orange-500 text-white border-orange-500',
    },
    {
      key: '60_PLUS',
      label: isBn ? '৬০+ দিন' : '60+ Days',
      dot: 'bg-rose-500',
      activeCls: 'bg-rose-600 text-white border-rose-600',
    },
  ];

  const columns = [
    { key: 'invoice_no', label: isBn ? 'বিল নম্বর' : 'Bill No.' },
    { key: 'unit_resident', label: isBn ? 'ফ্ল্যাট ও ভাড়াটিয়া' : 'Flat & Tenant' },
    { key: 'due_date', label: isBn ? 'শেষ তারিখ' : 'Due Date' },
    { key: 'aging', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'late_fee', label: isBn ? 'বিলম্ব ফি' : 'Late Fee', align: 'right' },
    { key: 'due_amount', label: isBn ? 'বকেয়া টাকা' : 'Due Amount', align: 'right' },
    { key: 'actions', label: isBn ? 'পদক্ষেপ' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4-Tab Rent & Bills Navigation */}
      <BillingSubNav />

      {/* 5-Column Aging Buckets KPI Strip */}
      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label={isBn ? 'সময় বাকি' : 'Not Due Yet'}
          value={formatMoney(summary.current)}
          subtitle={isBn ? 'নির্ধারিত তারিখের মধ্যে' : 'Within due date'}
          icon={CheckCircle2}
          accent="teal"
        />
        <KpiCard
          label={isBn ? '১–৩০ দিন বকেয়া' : '1–30 Days Overdue'}
          value={formatMoney(summary.bucket_1_30)}
          subtitle={isBn ? 'তারিখ পার হয়েছে' : 'Past due date'}
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label={isBn ? '৩১–৬০ দিন বকেয়া' : '31–60 Days Overdue'}
          value={formatMoney(summary.bucket_31_60)}
          subtitle={isBn ? 'রিমাইন্ডার পাঠানো জরুরি' : 'Follow up needed'}
          icon={AlertTriangle}
          accent="amber"
        />
        <KpiCard
          label={isBn ? '৬১–৯০ দিন বকেয়া' : '61–90 Days Overdue'}
          value={formatMoney(summary.bucket_61_90)}
          subtitle={isBn ? 'দীর্ঘদিনের বকেয়া' : 'Long overdue'}
          icon={AlertTriangle}
          accent="red"
        />
        <KpiCard
          label={isBn ? '৯০+ দিন বকেয়া' : '90+ Days Overdue'}
          value={formatMoney(summary.bucket_90_plus)}
          subtitle={isBn ? 'জরুরি পদক্ষেপ নিন' : 'Urgent attention'}
          icon={ShieldAlert}
          accent="red"
        />
      </div>

      {/* Aging Dues Table */}
      <DataTableShell
        primaryAction={{
          label: runningJob
            ? isBn
              ? 'হিসাব হচ্ছে...'
              : 'Updating...'
            : isBn
              ? 'বিলম্ব ফি হিসাব'
              : 'Update Late Fees',
          icon: Zap,
          disabled: runningJob,
          onClick: handleRunLateFeeJob,
        }}
        secondaryActions={[
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchDues,
          },
        ]}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder={
          isBn ? 'বিল নম্বর, ভাড়াটিয়া বা ফ্ল্যাট খুঁজুন...' : 'Search bill #, tenant, flat...'
        }
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {agingTabs.map((tab) => {
              const active = agingFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setAgingFilter(tab.key);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors ${
                    active
                      ? tab.activeCls
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        }
        columns={columns}
        isEmpty={!loading && filteredInvoices.length === 0}
        emptyState={
          <div className="py-8">
            <p className="font-semibold text-[14px] text-[#0F172A]">
              {isBn ? 'কোনো বকেয়া বিল নেই' : 'No unpaid bills'}
            </p>
            <p className="text-[13px] text-[#64748B] mt-1">
              {isBn
                ? 'এই ফিল্টারে কোনো বকেয়া ভাড়া বা ইউটিলিটি বিল পাওয়া যায়নি।'
                : 'No unpaid or overdue bills match this filter.'}
            </p>
          </div>
        }
        pagination={{
          from: filteredInvoices.length === 0 ? 0 : (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, filteredInvoices.length),
          total: filteredInvoices.length,
          page,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {pagedInvoices.map((inv) => {
          const days = Number(inv.overdue_days || 0);
          const isCurrent = days === 0;
          const isSevere = days > 30;
          const waUrl = buildWhatsAppReminderUrl(inv.tenant_phone, inv, isBn);

          return (
            <tr
              key={inv.id}
              onClick={() => navigate(`/billing/invoices/${inv.id}`)}
              className="hover:bg-[#F8FAFC] transition-colors cursor-pointer text-[13.5px]"
            >
              <td
                className="px-5 py-3.5 whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <Link
                  to={`/billing/invoices/${inv.id}`}
                  className="font-mono text-[12.5px] font-semibold text-[#0F766E] hover:underline tabular-nums"
                >
                  {inv.invoice_no}
                </Link>
              </td>
              <td className="px-5 py-3.5">
                <div className="font-semibold text-[#0F172A]">
                  {isBn ? `ফ্ল্যাট ${inv.unit_no}` : `Flat ${inv.unit_no}`} · {inv.tenant_name}
                </div>
                <div className="text-[12px] text-[#64748B] tabular-nums mt-0.5">
                  {inv.building_name}
                  {inv.tenant_phone ? ` · ${inv.tenant_phone}` : ''}
                </div>
              </td>
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {formatDate(inv.due_date)}
              </td>
              <td className="px-5 py-3.5 whitespace-nowrap">
                {isCurrent ? (
                  <StatusBadge status="ACTIVE" label={isBn ? 'সময় বাকি' : 'Not Due'} />
                ) : (
                  <StatusBadge
                    status={isSevere ? 'OVERDUE' : 'PENDING'}
                    label={isBn ? `${days} দিন বিলম্বিত` : `${days}d Overdue`}
                  />
                )}
              </td>
              <td className="px-5 py-3.5 text-right tabular-nums whitespace-nowrap">
                {Number(inv.late_fee) > 0 ? (
                  <span className="text-rose-600 font-semibold">
                    +{formatMoney(inv.late_fee)}
                  </span>
                ) : (
                  <span className="text-[#94A3B8]">৳0</span>
                )}
              </td>
              <td className="px-5 py-3.5 text-right font-bold text-[#D97706] tabular-nums whitespace-nowrap">
                {formatMoney(inv.due_amount)}
              </td>
              <td
                className="px-5 py-3.5 text-right whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  {canCollectPayment && (
                    <button
                      type="button"
                      onClick={() => openCollectModal(inv)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold transition-colors"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {isBn ? 'আদায়' : 'Collect'}
                    </button>
                  )}
                  {inv.tenant_phone && (
                    <a
                      href={`tel:${inv.tenant_phone}`}
                      title={isBn ? 'কল করুন' : 'Call'}
                      className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={isBn ? 'হোয়াটসঅ্যাপ রিমাইন্ডার' : 'WhatsApp reminder'}
                      className="h-8 w-8 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 inline-flex items-center justify-center text-emerald-700 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {Number(inv.late_fee) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setWaivingInvoice(inv);
                        setWaiveReason('');
                        setWaiveModalOpen(true);
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#334155]"
                    >
                      {isBn ? 'মওকুফ' : 'Waive'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                    title={isBn ? 'বিল দেখুন' : 'View bill'}
                    className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </DataTableShell>

      {/* Modal: Quick Collect Payment */}
      <Dialog open={Boolean(collectInvoice)} onOpenChange={(open) => !open && setCollectInvoice(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold font-display text-[#0F172A]">
              {isBn ? 'ভাড়া আদায় করুন' : 'Collect Payment'}
            </DialogTitle>
            <DialogDescription>
              {collectInvoice
                ? isBn
                  ? `ফ্ল্যাট ${collectInvoice.unit_no} (${collectInvoice.building_name}) · ${collectInvoice.tenant_name}`
                  : `Flat ${collectInvoice.unit_no} (${collectInvoice.building_name}) · ${collectInvoice.tenant_name}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {collectInvoice && (
            <form onSubmit={handleQuickCollect} className="space-y-4 mt-1">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between text-[13.5px]">
                <div>
                  <div className="text-[12px] text-[#64748B]">{isBn ? 'বিল নম্বর' : 'Bill No.'}</div>
                  <div className="font-mono font-semibold text-[#0F172A]">{collectInvoice.invoice_no}</div>
                </div>
                <div className="text-right">
                  <div className="text-[12px] text-[#64748B]">{isBn ? 'বকেয়া টাকা' : 'Due Amount'}</div>
                  <div className="text-[16px] font-bold text-[#D97706] tabular-nums">
                    {formatMoney(collectInvoice.due_amount)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'আদায়ের পরিমাণ (৳)' : 'Amount Received (৳)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={Number(collectInvoice.due_amount)}
                  required
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[14px] font-semibold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setCollectMethod(m.value)}
                      className={`h-9 rounded-xl border text-[12.5px] font-semibold transition-colors ${
                        collectMethod === m.value
                          ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                          : 'bg-white border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {isBn ? m.labelBn : m.label}
                    </button>
                  ))}
                </div>
              </div>

              {collectMethod !== 'CASH' && (
                <div>
                  <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                    {isBn ? 'ট্রানজেকশন / রেফারেন্স নম্বর' : 'Transaction / Reference No.'}
                  </label>
                  <input
                    type="text"
                    value={collectRef}
                    onChange={(e) => setCollectRef(e.target.value)}
                    placeholder={isBn ? 'যেমন: TrxID 8A92...' : 'e.g. TrxID or Bank Ref'}
                    className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
                  {isBn ? 'নোট (ঐচ্ছিক)' : 'Note (optional)'}
                </label>
                <input
                  type="text"
                  value={collectNote}
                  onChange={(e) => setCollectNote(e.target.value)}
                  placeholder={isBn ? 'যেমন: নগদ গ্রহণ করা হয়েছে' : 'e.g. Received in cash'}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCollectInvoice(null)}
                  disabled={collecting}
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </Button>
                <Button
                  type="submit"
                  disabled={collecting}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white gap-2"
                >
                  {collecting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isBn ? 'পেমেন্ট নিশ্চিত করুন' : 'Confirm Payment'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Waive Late Fee */}
      <Dialog open={waiveModalOpen} onOpenChange={setWaiveModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? 'বিলম্ব ফি মওকুফ করুন' : 'Waive late fee'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? `${waivingInvoice?.invoice_no} বিলের ${formatMoney(waivingInvoice?.late_fee || 0)} বিলম্ব ফি মওকুফ করা হচ্ছে।`
                : `Waiving ${formatMoney(waivingInvoice?.late_fee || 0)} late fee on ${waivingInvoice?.invoice_no}.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleWaiveSubmit} className="px-6 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[12.5px] font-semibold text-[#0F172A]">
                {isBn ? 'মওকুফের কারণ' : 'Reason'}
              </Label>
              <Input
                placeholder={isBn ? 'যেমন: প্রথমবার ছাড় বা ব্যাংক বিলম্ব' : 'e.g. Bank delay or first-time waiver'}
                value={waiveReason}
                onChange={(e) => setWaiveReason(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setWaiveModalOpen(false)}
                disabled={waiving}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={waiving}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-2"
              >
                {waiving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isBn ? 'মওকুফ নিশ্চিত করুন' : 'Confirm Waiver'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
