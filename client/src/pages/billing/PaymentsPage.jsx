import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { InfoCallout } from '@/components/ui/InfoCallout';
import { Button } from '@/components/ui/button';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatDate, formatMoney, formatPaymentMethod, formatEntityId, getTodayDhaka } from '@/lib/utils';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { toast } from 'sonner';
import {
  Plus,
  Printer,
  Download,
  Ban,
  Layers,
  CheckCircle2,
  RefreshCw,
  Smartphone,
  Banknote,
  Loader2,
} from 'lucide-react';

export default function PaymentsPage() {
  const { hasPermission } = useAuth();
  const { selectedBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const canVoidPayment = hasPermission('payment.void');
  const [searchParams, setSearchParams] = useSearchParams();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [voidFilter, setVoidFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Collect Payment Modal (Single Invoice)
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectSubmitting, setCollectSubmitting] = useState(false);
  const [collectForm, setCollectForm] = useState({
    invoice_id: '',
    amount: '',
    method: 'CASH',
    reference_no: '',
    paid_on: getTodayDhaka(),
    note: '',
  });

  // FIFO Collect Modal
  const [fifoModalOpen, setFifoModalOpen] = useState(false);
  const [fifoSubmitting, setFifoSubmitting] = useState(false);
  const [tenants, setTenants] = useState([]);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [fifoForm, setFifoForm] = useState({
    tenant_id: '',
    amount: '',
    method: 'BKASH',
    reference_no: '',
    paid_on: getTodayDhaka(),
    note: '',
  });

  // Void Modal
  const [voidAlertOpen, setVoidAlertOpen] = useState(false);
  const [voidingPayment, setVoidingPayment] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidSubmitting, setVoidSubmitting] = useState(false);

  // Money Receipt Modal
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (searchTerm) params.search = searchTerm;
      if (methodFilter) params.method = methodFilter;
      if (voidFilter !== '') params.is_void = voidFilter;

      const res = await api.get('/payments', { params });
      const rawList = res.data?.data || res.data || [];
      setPayments(
        selectedBuildingId !== 'ALL'
          ? rawList.filter((p) => String(p.building_id) === String(selectedBuildingId))
          : rawList
      );
      if (res.meta) {
        setMeta(res.meta);
      }
    } catch (err) {
      console.error('Failed to load payments:', err);
      toast.error('Failed to load payment receipts');
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingInvoices = async () => {
    try {
      const [unpaidRes, partialRes] = await Promise.all([
        api.get('/invoices?status=UNPAID&limit=50'),
        api.get('/invoices?status=PARTIAL&limit=50'),
      ]);
      const list = [
        ...(unpaidRes.data || unpaidRes.data?.data || []),
        ...(partialRes.data || partialRes.data?.data || []),
      ];
      setPendingInvoices(list);
    } catch (err) {
      console.error('Failed to load pending invoices for payment modal:', err);
    }
  };

  const fetchTenants = async () => {
    try {
      const res = await api.get('/tenants');
      setTenants(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load tenants for FIFO collect:', err);
    }
  };

  useEffect(() => {
    fetchTenants();
    fetchPendingInvoices();
  }, []);

  useEffect(() => {
    const receiptParam = searchParams.get('receipt');
    if (receiptParam) {
      handleOpenReceipt(receiptParam);
      const next = new URLSearchParams(searchParams);
      next.delete('receipt');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPayments();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, methodFilter, voidFilter, page, selectedBuildingId]);

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    try {
      setCollectSubmitting(true);
      const res = await api.post('/payments', {
        invoice_id: Number(collectForm.invoice_id),
        amount: Number(collectForm.amount),
        method: collectForm.method,
        reference_no: collectForm.reference_no,
        paid_on: collectForm.paid_on,
        note: collectForm.note,
      });

      const payData = res.data?.data || res.data || {};
      toast.success(`Payment recorded! Receipt #${payData.receipt_no || ''}`);
      setCollectModalOpen(false);
      setCollectForm({
        invoice_id: '',
        amount: '',
        method: 'CASH',
        reference_no: '',
        paid_on: getTodayDhaka(),
        note: '',
      });
      fetchPayments();
      fetchPendingInvoices();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to record payment';
      toast.error(msg);
    } finally {
      setCollectSubmitting(false);
    }
  };

  const handleFifoSubmit = async (e) => {
    e.preventDefault();
    try {
      setFifoSubmitting(true);
      const res = await api.post('/payments/collect', {
        tenant_id: Number(fifoForm.tenant_id),
        amount: Number(fifoForm.amount),
        method: fifoForm.method,
        reference_no: fifoForm.reference_no,
        paid_on: fifoForm.paid_on,
        note: fifoForm.note,
      });

      const fifoData = res.data?.data || res.data || {};
      const allocCount = fifoData.allocations?.length || 0;
      toast.success(
        `FIFO Collection: ৳${fifoData.total_collected || 0} settled across ${allocCount} invoice(s)`
      );
      setFifoModalOpen(false);
      setFifoForm({
        tenant_id: '',
        amount: '',
        method: 'BKASH',
        reference_no: '',
        paid_on: getTodayDhaka(),
        note: '',
      });
      fetchPayments();
      fetchPendingInvoices();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to collect FIFO dues';
      toast.error(msg);
    } finally {
      setFifoSubmitting(false);
    }
  };

  const handleVoidConfirm = async () => {
    if (!voidingPayment || !voidReason.trim()) {
      toast.error('Void reason is mandatory');
      return;
    }

    try {
      setVoidSubmitting(true);
      await api.patch(`/payments/${voidingPayment.id}/void`, {
        void_reason: voidReason.trim(),
      });
      toast.success(`Payment receipt #${voidingPayment.receipt_no} has been voided`);
      setVoidAlertOpen(false);
      setVoidReason('');
      setVoidingPayment(null);
      fetchPayments();
      fetchPendingInvoices();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to void payment';
      toast.error(msg);
    } finally {
      setVoidSubmitting(false);
    }
  };

  const handleOpenReceipt = async (paymentId) => {
    try {
      const res = await api.get(`/payments/${paymentId}/receipt`);
      setActiveReceipt(res.data?.data || res.data || null);
      setReceiptModalOpen(true);
    } catch (err) {
      toast.error('Failed to load money receipt');
    }
  };

  const handleDownloadReceiptPdf = async (paymentId, receiptNo) => {
    let url = null;
    try {
      toast.info('Generating receipt PDF...');
      const res = await api.get(`/payments/${paymentId}/receipt/pdf`, {
        responseType: 'blob',
      });
      url = window.URL.createObjectURL(new Blob([res], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${receiptNo || `receipt-${paymentId}`}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Money receipt PDF downloaded');
    } catch (err) {
      console.error('Failed to download receipt PDF:', err);
      toast.error('Could not download receipt PDF');
    } finally {
      if (url) {
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
    }
  };

  const kpis = useMemo(() => {
    const valid = payments.filter((p) => !p.is_void);
    const voided = payments.filter((p) => p.is_void);
    const totalCollected = valid.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const mobile = valid.filter((p) => ['BKASH', 'NAGAD'].includes(String(p.method || '').toUpperCase()));
    const mobileTotal = mobile.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const bankCash = valid.filter((p) =>
      ['CASH', 'BANK', 'CHEQUE'].includes(String(p.method || '').toUpperCase())
    );
    const bankCashTotal = bankCash.reduce((s, p) => s + (Number(p.amount) || 0), 0);

    return {
      totalCollected,
      clearedCount: valid.length,
      mobileTotal,
      mobileCount: mobile.length,
      bankCashTotal,
      bankCashCount: bankCash.length,
      voidCount: voided.length,
    };
  }, [payments]);

  const columns = [
    { key: 'receipt_no', label: isBn ? 'রসিদ নম্বর' : 'Receipt No.' },
    { key: 'tenant', label: isBn ? 'ভাড়াটিয়া ও ফ্ল্যাট' : 'Tenant & Flat' },
    { key: 'invoice', label: isBn ? 'বিল' : 'Bill' },
    { key: 'paid_on', label: isBn ? 'তারিখ' : 'Date Paid' },
    { key: 'method', label: isBn ? 'মাধ্যম' : 'Method' },
    { key: 'reference', label: isBn ? 'রেফারেন্স' : 'Reference' },
    { key: 'amount', label: isBn ? 'টাকা' : 'Amount', align: 'right' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট আদায়' : 'Total Collected'}
          value={formatMoney(kpis.totalCollected)}
          subtitle={
            isBn ? `${kpis.clearedCount}টি নিশ্চিত রসিদ` : `${kpis.clearedCount} confirmed receipts`
          }
          icon={CheckCircle2}
          accent="emerald"
          highlight
        />
        <KpiCard
          label={isBn ? 'বিকাশ / নগদ' : 'bKash / Nagad'}
          value={formatMoney(kpis.mobileTotal)}
          subtitle={
            isBn ? `${kpis.mobileCount}টি মোবাইল ব্যাংকিং` : `${kpis.mobileCount} mobile payments`
          }
          icon={Smartphone}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'ব্যাংক / নগদ' : 'Bank / Cash'}
          value={formatMoney(kpis.bankCashTotal)}
          subtitle={
            isBn ? `${kpis.bankCashCount}টি ক্যাশ ও ব্যাংক রসিদ` : `${kpis.bankCashCount} cash & bank receipts`
          }
          icon={Banknote}
          accent="teal"
        />
        <KpiCard
          label={isBn ? 'বাতিল রসিদ' : 'Voided Receipts'}
          value={kpis.voidCount}
          subtitle={isBn ? 'হিসাব থেকে বাদ দেওয়া রসিদ' : 'Cancelled receipts'}
          icon={Ban}
          accent="red"
        />
      </div>

      {/* Payments Table */}
      <DataTableShell
        primaryAction={{
          label: isBn ? 'পেমেন্ট গ্রহণ' : 'Record Payment',
          icon: Plus,
          onClick: () => setCollectModalOpen(true),
        }}
        secondaryActions={[
          {
            label: isBn ? 'একাধিক বিল আদায়' : 'Pay Multiple Bills',
            icon: Layers,
            onClick: () => setFifoModalOpen(true),
          },
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchPayments,
          },
        ]}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder={
          isBn ? 'রসিদ নম্বর, বিল বা ভাড়াটিয়া খুঁজুন...' : 'Search receipt #, bill #, tenant...'
        }
        filters={
          <>
            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
            >
              <option value="">{isBn ? 'সব মাধ্যম' : 'All methods'}</option>
              <option value="CASH">{isBn ? 'নগদ (Cash)' : 'Cash'}</option>
              <option value="BANK">{isBn ? 'ব্যাংক ট্রান্সফার' : 'Bank Transfer'}</option>
              <option value="BKASH">{isBn ? 'বিকাশ' : 'bKash'}</option>
              <option value="NAGAD">{isBn ? 'নগদ' : 'Nagad'}</option>
              <option value="CHEQUE">{isBn ? 'চেক' : 'Cheque'}</option>
              <option value="ONLINE_MOCK">{isBn ? 'অনলাইন পেমেন্ট' : 'Online Payment'}</option>
              <option value="ADVANCE_ADJUST">{isBn ? 'অ্যাডভান্স সমন্বয়' : 'Advance Adjusted'}</option>
            </select>

            <select
              value={voidFilter}
              onChange={(e) => {
                setVoidFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
            >
              <option value="">{isBn ? 'সব স্ট্যাটাস' : 'All statuses'}</option>
              <option value="false">{isBn ? 'নিশ্চিত' : 'Cleared'}</option>
              <option value="true">{isBn ? 'বাতিল' : 'Voided'}</option>
            </select>
          </>
        }
        columns={columns}
        isEmpty={!loading && payments.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No payment transactions found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              Click &quot;Record payment&quot; or &quot;FIFO Collect&quot; to log a resident payment.
            </p>
          </div>
        }
        pagination={{
          from: (meta.total || payments.length) === 0 ? 0 : (page - 1) * (meta.limit || 10) + 1,
          to: Math.min(page * (meta.limit || 10), meta.total || payments.length),
          total: meta.total || payments.length,
          page,
          totalPages: meta.totalPages || 1,
          onPageChange: setPage,
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={9} className="px-5 py-8 text-center text-[#475569]">
              Loading payment transactions...
            </td>
          </tr>
        ) : (
          payments.map((p) => (
            <tr
              key={p.id}
              onClick={() => handleOpenReceipt(p.id)}
              className={`hover:bg-[#F9FAFB] transition-colors cursor-pointer ${
                p.is_void ? 'opacity-60 bg-[#F9FAFB]' : ''
              }`}
            >
              <td className="px-5 py-3.5 whitespace-nowrap">
                <span
                  className={`font-semibold text-[#0F172A] tabular-nums ${
                    p.is_void ? 'line-through' : ''
                  }`}
                >
                  {p.receipt_no}
                </span>
              </td>
              <td className="px-5 py-3.5">
                <div className="font-semibold text-[#0F172A]">{p.tenant_name}</div>
                <div className="text-[11px] text-[#475569] mt-0.5">
                  {p.building_name} #{p.unit_no}
                </div>
              </td>
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {p.invoice_no}
              </td>
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {formatDate(p.paid_on)}
              </td>
              <td className="px-5 py-3.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-medium text-[#334155]">
                  {formatPaymentMethod(p.method)}
                </span>
              </td>
              <td className="px-5 py-3.5 text-[11.5px] text-[#475569] tabular-nums">
                {p.reference_no || '—'}
              </td>
              <td
                className={`px-5 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${
                  p.is_void ? 'text-[#475569] line-through' : 'text-[#059669]'
                }`}
              >
                {formatMoney(p.amount)}
              </td>
              <td className="px-5 py-3.5">
                <StatusBadge status={p.is_void ? 'VOID' : 'CLEARED'} />
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                    title="Download Receipt PDF"
                    className="h-7 w-7 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#ECFDF5] hover:border-[#A7F3D0] inline-flex items-center justify-center text-[#059669] transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenReceipt(p.id)}
                    title="View / Print Slip"
                    className="h-7 w-7 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F0F9FF] hover:border-[#BAE6FD] inline-flex items-center justify-center text-[#0284C7] transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  {!p.is_void && canVoidPayment && (
                    <button
                      type="button"
                      onClick={() => {
                        setVoidingPayment(p);
                        setVoidReason('');
                        setVoidAlertOpen(true);
                      }}
                      title="Void Receipt"
                      className="h-7 w-7 rounded-md border border-[#FECDD3] bg-white hover:bg-[#FFF1F2] inline-flex items-center justify-center text-[#E11D48] transition-colors"
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </DataTableShell>

      {/* Modal 1: Record a Payment (Single Invoice) */}
      <Dialog open={collectModalOpen} onOpenChange={setCollectModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Record a payment
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Record a collection payment against a specific unpaid or partial invoice.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCollectSubmit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              PAYMENT DETAILS
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">
                Invoice / Tenant *
              </Label>
              <select
                className="w-full flex h-9 rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                value={collectForm.invoice_id}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  const inv = pendingInvoices.find((i) => String(i.id) === String(selectedId));
                  setCollectForm((prev) => ({
                    ...prev,
                    invoice_id: selectedId,
                    amount: inv ? (Number(inv.total) - Number(inv.paid_amount)).toFixed(2) : prev.amount,
                  }));
                }}
                required
              >
                <option value="">-- Choose an unpaid / partial invoice --</option>
                {pendingInvoices.map((inv) => {
                  const due = Number(inv.total) - Number(inv.paid_amount);
                  return (
                    <option key={inv.id} value={inv.id}>
                      {inv.tenant_name || 'Tenant'} — Unit {inv.unit_no} ({inv.invoice_no} · Due: {formatMoney(due)})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Amount received (BDT ৳) *
                </Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="0.00"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={collectForm.amount}
                  onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Date received *
                </Label>
                <Input
                  type="date"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={collectForm.paid_on}
                  onChange={(e) => setCollectForm({ ...collectForm, paid_on: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Payment method
                </Label>
                <select
                  className="w-full flex h-9 rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                  value={collectForm.method}
                  onChange={(e) => setCollectForm({ ...collectForm, method: e.target.value })}
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank Transfer</option>
                  <option value="BKASH">bKash</option>
                  <option value="NAGAD">Nagad</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Reference (TrxID / Cheque #)
                </Label>
                <Input
                  placeholder="e.g. BKASH-TRX-88412A"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                  value={collectForm.reference_no}
                  onChange={(e) =>
                    setCollectForm({ ...collectForm, reference_no: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">
                Notes (optional)
              </Label>
              <Input
                placeholder="e.g. Rent & utility full settlement"
                className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                value={collectForm.note}
                onChange={(e) => setCollectForm({ ...collectForm, note: e.target.value })}
              />
            </div>

            <InfoCallout
              title="FIFO Auto-Allocation Enabled"
              description="Payment pays the oldest open charges first. Money receipt PDF is generated automatically."
            />

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCollectModalOpen(false)}
                disabled={collectSubmitting}
                className="border-[#E5E7EB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={collectSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {collectSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Record payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 2: FIFO Collect */}
      <Dialog open={fifoModalOpen} onOpenChange={setFifoModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Collect tenant dues (FIFO)
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Enter a lump sum payment to settle a resident&apos;s oldest unpaid invoices automatically.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFifoSubmit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              PAYMENT DETAILS
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">
                Tenant *
              </Label>
              <select
                className="w-full flex h-9 rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                value={fifoForm.tenant_id}
                onChange={(e) => setFifoForm({ ...fifoForm, tenant_id: e.target.value })}
                required
              >
                <option value="">-- Select Tenant --</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {formatEntityId('tenant', t.id)} · {t.full_name} ({t.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Amount received (BDT ৳) *
                </Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="0.00"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={fifoForm.amount}
                  onChange={(e) => setFifoForm({ ...fifoForm, amount: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Date received *
                </Label>
                <Input
                  type="date"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={fifoForm.paid_on}
                  onChange={(e) => setFifoForm({ ...fifoForm, paid_on: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Payment method
                </Label>
                <select
                  className="w-full flex h-9 rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                  value={fifoForm.method}
                  onChange={(e) => setFifoForm({ ...fifoForm, method: e.target.value })}
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank Transfer</option>
                  <option value="BKASH">bKash</option>
                  <option value="NAGAD">Nagad</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Reference (TrxID / Cheque #)
                </Label>
                <Input
                  placeholder="Optional"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                  value={fifoForm.reference_no}
                  onChange={(e) => setFifoForm({ ...fifoForm, reference_no: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">
                Notes (optional)
              </Label>
              <Input
                placeholder="e.g. Lump sum quarterly settlement"
                className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                value={fifoForm.note}
                onChange={(e) => setFifoForm({ ...fifoForm, note: e.target.value })}
              />
            </div>

            <InfoCallout
              title="FIFO Auto-Allocation Enabled"
              description="Payment pays the oldest open charges first. Money receipt PDF is generated automatically."
            />

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFifoModalOpen(false)}
                disabled={fifoSubmitting}
                className="border-[#E5E7EB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={fifoSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {fifoSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Record payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 3: Void Payment Confirmation */}
      <AlertDialog open={voidAlertOpen} onOpenChange={setVoidAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-[#D63333]">
              <Ban className="h-5 w-5" /> Void Payment Receipt #{voidingPayment?.receipt_no}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Voiding will reverse the ৳{voidingPayment?.amount} payment on invoice{' '}
              <strong>{voidingPayment?.invoice_no}</strong> and restore its due balance. Voiding cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 py-2 text-xs">
            <Label className="text-[12px] font-semibold text-[#0F172A]">
              Mandatory Void Reason *
            </Label>
            <Input
              placeholder="e.g. Bounced cheque, erroneous cash entry, double entry"
              className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              required
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={voidSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleVoidConfirm}
              disabled={voidSubmitting || !voidReason.trim()}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {voidSubmitting ? 'Voiding...' : 'Confirm Void'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal 4: Digital Money Receipt Slip */}
      <Dialog open={receiptModalOpen} onOpenChange={setReceiptModalOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          {activeReceipt && (
            <div>
              <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
                <div className="flex items-center justify-between pr-6">
                  <div className="flex items-center gap-2.5">
                    <HomeBaseIcon className="h-7 w-7 shrink-0" />
                    <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
                      Official Money Receipt
                    </DialogTitle>
                  </div>
                  <StatusBadge status={activeReceipt.is_void ? 'VOID' : 'PAID'} />
                </div>
                <DialogDescription className="text-[12px] text-[#475569]">
                  Receipt #{activeReceipt.receipt_no} · Issued {formatDate(activeReceipt.paid_on)}
                </DialogDescription>
              </DialogHeader>

              <div className="px-6 py-4 space-y-4 text-xs">
                <div className="p-4 border border-[#E5E7EB] rounded-[10px] bg-[#F9FAFB] flex justify-between items-center">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-[0.6px] text-[#334155]">
                      RECEIVED FROM
                    </span>
                    <p className="font-bold text-[14px] text-[#0F172A] mt-0.5">
                      {activeReceipt.tenant_id ? `${formatEntityId('tenant', activeReceipt.tenant_id)} · ` : ''}
                      {activeReceipt.tenant_name}
                    </p>
                    <p className="text-[#475569]">
                      {activeReceipt.unit_id ? `${formatEntityId('unit', activeReceipt.unit_id)} · ` : ''}
                      Unit {activeReceipt.unit_no} · {activeReceipt.building_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] uppercase font-bold tracking-[0.6px] text-[#334155]">
                      AMOUNT PAID
                    </span>
                    <p className="text-[20px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                      {formatMoney(activeReceipt.amount)}
                    </p>
                    <p className="text-[#475569] font-medium">
                      via {formatPaymentMethod(activeReceipt.method)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-b border-[#E5E7EB] py-3 text-xs">
                  <div className="flex justify-between py-0.5">
                    <span className="text-[#475569]">Linked Invoice</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      {activeReceipt.invoice_no}
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-[#475569]">Invoice Total</span>
                    <span className="tabular-nums text-[#0F172A]">
                      {formatMoney(activeReceipt.invoice_total)}
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-[#475569]">Remaining Invoice Due</span>
                    <span className="font-bold text-[#0F172A] tabular-nums">
                      {formatMoney(activeReceipt.invoice_due_amount)}
                    </span>
                  </div>
                  {activeReceipt.reference_no && (
                    <div className="flex justify-between py-0.5">
                      <span className="text-[#475569]">Transaction Reference</span>
                      <span className="tabular-nums text-[#0F172A]">
                        {activeReceipt.reference_no}
                      </span>
                    </div>
                  )}
                  {activeReceipt.note && (
                    <div className="flex justify-between py-0.5">
                      <span className="text-[#475569]">Note</span>
                      <span className="text-[#0F172A]">{activeReceipt.note}</span>
                    </div>
                  )}
                </div>

                {activeReceipt.is_void && (
                  <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#D63333] text-xs">
                    <strong>Payment Voided:</strong> {activeReceipt.void_reason} (by{' '}
                    {activeReceipt.voided_by_name || 'Admin'})
                  </div>
                )}
              </div>

              <DialogFooter className="px-6 py-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 sm:justify-between">
                <span className="text-[11px] text-[#475569]">
                  Received by: {activeReceipt.received_by_name || 'Online / Auto-Adjustment'}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownloadReceiptPdf(activeReceipt.id, activeReceipt.receipt_no)}
                    className="border-[#E5E7EB] text-[#0F172A] gap-1.5"
                  >
                    <Download className="h-4 w-4" /> Download Receipt PDF
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.print()}
                    className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-1.5"
                  >
                    <Printer className="h-4 w-4" /> Print Receipt Slip
                  </Button>
                </div>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
