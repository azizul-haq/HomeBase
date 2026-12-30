import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  formatPaymentMethod,
  formatHumanLabel,
} from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { toast } from 'sonner';
import {
  Receipt,
  CreditCard,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Smartphone,
  Wallet,
  Eye,
  TrendingUp,
  Clock,
  Landmark,
  ShieldCheck,
  Loader2,
  RefreshCw,
  XCircle,
  Search,
} from 'lucide-react';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

const GATEWAYS = [
  { id: 'BKASH', label: 'bKash', fullLabel: 'bKash Wallet', icon: Smartphone },
  { id: 'NAGAD', label: 'Nagad', fullLabel: 'Nagad Wallet', icon: Smartphone },
  { id: 'CARD', label: 'Card', fullLabel: 'Debit / Credit Card', icon: CreditCard },
  { id: 'BANK', label: 'Bank', fullLabel: 'Bank Transfer', icon: Landmark },
];

function getReceiptMethodLabel(payment) {
  if (!payment) return '—';
  const note = String(payment.note || '').toLowerCase();
  if (note.includes('debit / credit card') || String(payment.reference_no || '').startsWith('CARD-')) {
    return 'Debit / Credit Card';
  }
  return formatPaymentMethod(payment.method);
}

function getGatewayLabel(gatewayId) {
  return GATEWAYS.find((g) => g.id === gatewayId)?.fullLabel || formatPaymentMethod(gatewayId);
}

function formatCompactMoney(val) {
  const num = Number(val) || 0;
  if (num === 0) return '৳0';
  if (Math.abs(num) >= 100000) return `৳${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (Math.abs(num) >= 1000) return `৳${(num / 1000).toFixed(0)}k`;
  return `৳${num}`;
}

function PaymentAnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((s, e) => s + Number(e.value || 0), 0);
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

export default function TenantInvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const outletContext = useOutletContext() || {};
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('ALL');
  const [receiptSearch, setReceiptSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState(null);

  // Payment Sandbox Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [gateway, setGateway] = useState('BKASH');
  const [amountMode, setAmountMode] = useState('FULL');
  const [payAmount, setPayAmount] = useState('');
  const [simStep, setSimStep] = useState(1); // 1: Method & Amount, 2: Credentials/OTP, 3: Success, 4: Failed
  const [walletNumber, setWalletNumber] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [stepError, setStepError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [breakdownInvoice, setBreakdownInvoice] = useState(null);

  const submittingRef = useRef(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [invRes, payRes] = await Promise.all([
        api.get('/portal/invoices'),
        api.get('/portal/payments'),
      ]);
      const invList = invRes.data?.data || invRes.data || [];
      const payList = payRes.data?.data || payRes.data || [];
      setInvoices(Array.isArray(invList) ? invList : []);
      setPayments(Array.isArray(payList) ? payList.filter((p) => !p.is_void) : []);
    } catch (err) {
      console.error('Failed to load invoices:', err);
      setLoadError(err.message || 'Failed to load billing history');
      toast.error('Failed to load billing history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (loading || invoices.length === 0) return;
    const payId = searchParams.get('pay');
    if (!payId) return;
    const target = invoices.find((inv) => String(inv.id) === String(payId));
    if (target && Number(target.total) - Number(target.paid_amount) > 0 && target.status !== 'CANCELLED') {
      handleOpenPayModal(target);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('pay');
    setSearchParams(next, { replace: true });
  }, [loading, invoices, searchParams, setSearchParams]);

  const summary = useMemo(() => {
    const activeInvs = invoices.filter((i) => i.status !== 'CANCELLED');
    const totalBilled = activeInvs.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const totalPaid = activeInvs.reduce((s, i) => s + (Number(i.paid_amount) || 0), 0);
    const pendingDue = Math.max(0, totalBilled - totalPaid);
    const settledPct = totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 100;
    const unpaid = activeInvs
      .filter((i) => Number(i.total) - Number(i.paid_amount) > 0)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
    return {
      totalBilled,
      totalPaid,
      pendingDue,
      settledPct,
      nextUnpaid: unpaid[0] || null,
      unpaidCount: unpaid.length,
      invoiceCount: activeInvs.length,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return invoices.filter((inv) => {
      const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
      const isUnpaid = due > 0 && inv.status !== 'CANCELLED';
      if (invoiceStatusFilter === 'UNPAID' && !isUnpaid) return false;
      if (invoiceStatusFilter === 'PAID' && isUnpaid) return false;
      if (!q) return true;
      return `${inv.invoice_no || ''} ${formatBillingMonth(inv.billing_month)} ${inv.status || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [invoices, invoiceSearch, invoiceStatusFilter]);

  const filteredPayments = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) =>
      `${p.receipt_no || ''} ${getReceiptMethodLabel(p)} ${p.invoice_no || ''} ${formatDate(p.paid_on)}`
        .toLowerCase()
        .includes(q)
    );
  }, [payments, receiptSearch]);

  const analyticsBars = useMemo(() => {
    return [...invoices]
      .filter((i) => i.status !== 'CANCELLED')
      .sort((a, b) => new Date(b.billing_month) - new Date(a.billing_month))
      .slice(0, 6)
      .reverse()
      .map((inv) => {
        const tot = Number(inv.total) || 0;
        const pd = Number(inv.paid_amount) || 0;
        const due = Math.max(0, tot - pd);
        const fullMonth = formatBillingMonth(inv.billing_month);
        return {
          id: inv.id,
          month: fullMonth.split(' ')[0] || fullMonth,
          fullMonth,
          paid: pd,
          pending: due,
          total: tot,
        };
      });
  }, [invoices]);

  const handleDownloadPdf = async (id, invoiceNo) => {
    let url = null;
    try {
      setDownloadingInvoiceId(id);
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
      url = window.URL.createObjectURL(new Blob([res], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoiceNo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Invoice downloaded');
    } catch (err) {
      console.error('Failed to download invoice PDF:', err);
      toast.error(err.message || 'Could not download PDF invoice');
    } finally {
      setDownloadingInvoiceId(null);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const handleDownloadReceiptPdf = async (paymentId, receiptNo) => {
    if (!paymentId) return;
    let url = null;
    try {
      setDownloadingReceiptId(paymentId);
      const res = await api.get(`/payments/${paymentId}/receipt/pdf`, { responseType: 'blob' });
      url = window.URL.createObjectURL(new Blob([res], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${receiptNo || `receipt-${paymentId}`}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Receipt PDF downloaded');
    } catch (err) {
      console.error('Failed to download receipt PDF:', err);
      toast.error(err.message || 'Could not download receipt PDF');
    } finally {
      setDownloadingReceiptId(null);
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const selectedDue = selectedInvoice
    ? Math.max(0, Number(selectedInvoice.total || 0) - Number(selectedInvoice.paid_amount || 0))
    : 0;

  const handleOpenPayModal = (inv, preferredGateway = 'BKASH') => {
    if (!inv) return;
    const due = Math.max(0, Number(inv.total || 0) - Number(inv.paid_amount || 0));
    setSelectedInvoice(inv);
    setAmountMode('FULL');
    setPayAmount(String(due));
    setGateway(preferredGateway);
    setSimStep(1);
    setWalletNumber('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
    setBankRef('');
    setOtpCode('');
    setSimulateFailure(false);
    setStepError('');
    setPaymentReceipt(null);
    setPayModalOpen(true);
  };

  const handleSelectAmountPreset = (mode) => {
    setAmountMode(mode);
    setStepError('');
    if (mode === 'FULL') {
      setPayAmount(String(selectedDue));
    } else if (mode === 'HALF') {
      setPayAmount(String(Math.round(selectedDue * 0.5)));
    }
  };

  const handleContinueToCredentials = () => {
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setStepError('Please enter a payment amount greater than ৳0.');
      return;
    }
    if (amt > selectedDue + 0.001) {
      setStepError(`Amount cannot exceed the remaining balance of ${formatMoney(selectedDue)}.`);
      return;
    }
    setStepError('');
    setSimStep(2);
  };

  const handleFillTestDetails = () => {
    setStepError('');
    if (gateway === 'BKASH' || gateway === 'NAGAD') {
      setWalletNumber('01711234501');
    } else if (gateway === 'CARD') {
      setCardNumber('4242 4242 4242 4242');
      setCardExpiry('12/28');
      setCardCvc('424');
    } else {
      setBankRef('EFTN-SANDBOX-9012');
    }
    setOtpCode('123456');
  };

  const handleProcessPayment = async () => {
    if (submittingRef.current || processing) return;

    // Validate gateway-specific credentials
    if (gateway === 'BKASH' || gateway === 'NAGAD') {
      if (!BD_PHONE_REGEX.test(walletNumber.trim())) {
        setStepError(`Enter a valid 11-digit ${gateway === 'BKASH' ? 'bKash' : 'Nagad'} number (e.g. 01711234501).`);
        return;
      }
    } else if (gateway === 'CARD') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) {
        setStepError('Enter a valid card number (or click "Fill test card").');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setStepError('Enter card expiry as MM/YY (e.g. 12/28).');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setStepError('Enter a valid 3 or 4 digit CVC.');
        return;
      }
    } else if (gateway === 'BANK') {
      if (bankRef.trim().length < 4) {
        setStepError('Enter a valid bank account or transfer reference number.');
        return;
      }
    }

    if (otpCode.trim() !== '123456') {
      setStepError('Enter sandbox OTP 123456 to confirm this test payment.');
      return;
    }

    setStepError('');

    // QA simulation toggle for declined payment
    if (simulateFailure) {
      setProcessing(true);
      setTimeout(() => {
        setProcessing(false);
        setSimStep(4);
      }, 450);
      return;
    }

    try {
      submittingRef.current = true;
      setProcessing(true);
      const refSuffix = Date.now().toString().slice(-6);
      const referenceNo =
        gateway === 'BANK'
          ? `BANK-${bankRef.trim().toUpperCase().slice(0, 24)}`
          : `${gateway}-SIM-${refSuffix}`;
      const payload = {
        invoice_id: Number(selectedInvoice.id),
        amount: Number(payAmount),
        gateway,
        reference_no: referenceNo,
        wallet_or_account:
          gateway === 'CARD'
            ? `****${cardNumber.replace(/\D/g, '').slice(-4)}`
            : gateway === 'BANK'
              ? bankRef.trim()
              : walletNumber.trim(),
      };
      const res = await api.post('/portal/pay-mock', payload);
      setPaymentReceipt(res.data?.data || res.data);
      setSimStep(3);
      toast.success('Sandbox payment recorded successfully');
      fetchData();
      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      console.error('Payment failed:', err);
      setStepError(err.message || 'Payment processing failed. Please try again.');
      toast.error(err.message || 'Payment processing failed');
    } finally {
      setProcessing(false);
      submittingRef.current = false;
    }
  };

  const remainingAfterPay = Math.max(0, selectedDue - (Number(payAmount) || 0));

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
            onClick={fetchData}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* 1. Unified 3 KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard
            label="TOTAL BILLED"
            value={formatMoney(summary.totalBilled)}
            subtitle={`${summary.invoiceCount} invoice(s) recorded`}
            icon={Wallet}
            accent="teal"
          />
          <KpiCard
            label="AMOUNT PAID"
            value={formatMoney(summary.totalPaid)}
            subtitle={`${summary.settledPct}% settled`}
            icon={CheckCircle2}
            accent="emerald"
          />
          <KpiCard
            label="PENDING DUE"
            value={formatMoney(summary.pendingDue)}
            subtitle={
              summary.nextUnpaid
                ? `Next due ${formatDate(summary.nextUnpaid.due_date)}`
                : 'All dues cleared'
            }
            icon={AlertCircle}
            accent={summary.pendingDue > 0 ? 'amber' : 'emerald'}
          />
        </div>
      )}

      {/* 2. Asymmetric 8/4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Monthly Invoices & Dues */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EEF2F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2 shrink-0">
              <Receipt className="h-4 w-4 text-[#147A6E]" />
              Monthly Invoices &amp; Dues
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none sm:w-[190px]">
                <Search className="h-3.5 w-3.5 text-[#475569] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="Search INV- or month..."
                  className="h-8 w-full rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder:text-slate-500 outline-none focus:border-[#147A6E]"
                />
              </div>
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-0.5 text-[11.5px] font-semibold">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'UNPAID', label: 'Unpaid' },
                  { id: 'PAID', label: 'Paid' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInvoiceStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      invoiceStatusFilter === tab.id
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F4F7FA] border-b border-[#EEF2F6] text-[11px] font-bold uppercase tracking-[0.06em] text-[#334155]">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Billing Month</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {loading ? (
                  [...Array(4)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-5 py-3.5">
                        <Skeleton className="h-7 w-full rounded-lg" />
                      </td>
                    </tr>
                  ))
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#475569]">
                      {invoices.length === 0
                        ? 'No invoices generated for your account yet.'
                        : 'No invoices match the current search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                    return (
                      <tr key={inv.id} className="hover:bg-[#F4F7FA]/60 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-bold text-[#0F766E]">
                            {inv.invoice_no}
                          </div>
                          <div className="text-[11px] text-[#475569]">
                            Due {formatDate(inv.due_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#334155] font-medium whitespace-nowrap">
                          {formatBillingMonth(inv.billing_month)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-bold text-[#0F172A] tabular-nums">
                            {formatMoney(inv.total)}
                          </div>
                          {due > 0 && Number(inv.paid_amount) > 0 && (
                            <div className="text-[10.5px] text-[#F59E0B] font-medium tabular-nums">
                              Due {formatMoney(due)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setBreakdownInvoice(inv)}
                              title="View itemized breakdown"
                              className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F4F7FA] inline-flex items-center justify-center text-[#475569]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                              disabled={downloadingInvoiceId === inv.id}
                              title="Download Invoice PDF"
                              className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F4F7FA] inline-flex items-center justify-center text-[#0F766E] disabled:opacity-50"
                            >
                              {downloadingInvoiceId === inv.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                            </button>
                            {due > 0 && inv.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => handleOpenPayModal(inv)}
                                className="h-8 px-3 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[11.5px] font-semibold inline-flex items-center"
                              >
                                Pay Now
                              </button>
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
          <div className="md:hidden p-4 space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-xl" />)
            ) : filteredInvoices.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#475569]">
                {invoices.length === 0
                  ? 'No invoices generated for your account yet.'
                  : 'No invoices match the current search or filter.'}
              </div>
            ) : (
              filteredInvoices.map((inv) => {
                const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                return (
                  <div
                    key={inv.id}
                    className="rounded-xl border border-[#EEF2F6] bg-[#F4F7FA]/60 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-[13px] font-bold text-[#0F766E]">
                          {inv.invoice_no}
                        </div>
                        <div className="text-[11px] text-[#475569]">
                          {formatBillingMonth(inv.billing_month)} · Due {formatDate(inv.due_date)}
                        </div>
                      </div>
                      <StatusBadge status={inv.status} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EEF2F6] text-center text-[11.5px]">
                      <div>
                        <div className="text-[10px] uppercase text-[#334155]">Total</div>
                        <div className="font-semibold text-[#0F172A] tabular-nums">
                          {formatMoney(inv.total)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#334155]">Paid</div>
                        <div className="font-semibold text-[#10B981] tabular-nums">
                          {formatMoney(inv.paid_amount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#334155]">Balance</div>
                        <div className="font-bold text-[#0F172A] tabular-nums">
                          {formatMoney(due)}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {due > 0 && inv.status !== 'CANCELLED' && (
                        <Button
                          size="sm"
                          className="w-full h-9 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs font-semibold gap-1.5"
                          onClick={() => handleOpenPayModal(inv)}
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Pay Now (Sandbox)
                        </Button>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0] bg-white"
                          onClick={() => setBreakdownInvoice(inv)}
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={downloadingInvoiceId === inv.id}
                          className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0] bg-white text-[#0F766E]"
                          onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                        >
                          {downloadingInvoiceId === inv.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          PDF
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-5 py-3 bg-[#F4F7FA] border-t border-[#EEF2F6] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[#475569]">
              Showing <strong className="text-[#0F172A]">{filteredInvoices.length}</strong> of{' '}
              <strong className="text-[#0F172A]">{invoices.length}</strong> invoice(s)
            </span>
            <span className="text-[#475569]">
              Pending Balance:{' '}
              <strong className="text-[#0F172A] tabular-nums">
                {formatMoney(summary.pendingDue)}
              </strong>
            </span>
          </div>
        </div>

        {/* Right: Merged Quick Pay Sandbox + 2x2 Payment Method Pills */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#147A6E]" />
                Quick Pay Sandbox
              </h3>
              <Badge className="bg-[#E6F4F2] text-[#0F766E] border border-[#147A6E]/25 hover:bg-[#E6F4F2] text-[10px]">
                TEST MODE
              </Badge>
            </div>

            {summary.nextUnpaid ? (
              <div className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#475569]">Earliest Unpaid</span>
                  <span className="font-mono font-bold text-[#0F766E]">
                    {summary.nextUnpaid.invoice_no}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#475569]">Billing Month</span>
                  <span className="font-medium text-[#0F172A]">
                    {formatBillingMonth(summary.nextUnpaid.billing_month)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[13px] pt-2 border-t border-[#E5EAEB]">
                  <span className="font-medium text-[#334155]">Amount Due</span>
                  <span className="font-bold text-[#E11D48] tabular-nums">
                    {formatMoney(
                      Number(summary.nextUnpaid.total) - Number(summary.nextUnpaid.paid_amount)
                    )}
                  </span>
                </div>
                <Button
                  className="w-full h-9 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12.5px] font-semibold gap-1.5 mt-1"
                  onClick={() => handleOpenPayModal(summary.nextUnpaid)}
                >
                  <CreditCard className="h-3.5 w-3.5" /> Pay Now (Sandbox)
                </Button>
              </div>
            ) : (
              <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 text-center space-y-1">
                <CheckCircle2 className="h-6 w-6 text-[#059669] mx-auto" />
                <p className="text-[13px] font-bold text-[#065F46]">All caught up!</p>
                <p className="text-[11.5px] text-[#047857]">
                  You have no unpaid invoices due right now.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[#334155]">
                Pay directly with
              </div>
              <div className="grid grid-cols-2 gap-2">
                {GATEWAYS.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!summary.nextUnpaid}
                      onClick={() => summary.nextUnpaid && handleOpenPayModal(summary.nextUnpaid, m.id)}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-teal-50 hover:border-[#147A6E]/40 px-3 py-2 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0F172A] transition-colors disabled:opacity-60 disabled:hover:bg-[#F8FAFC]"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Icon className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
                        {m.label}
                      </span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[11.5px] text-[#475569] leading-relaxed">
              Sandbox OTP: <span className="font-mono font-bold text-[#0F172A]">123456</span>. Full or partial test payments — no real money is charged.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Bottom 2-Column Split: Recharts Payment Analytics + Searchable Payment Receipts History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Payment Analytics (Recharts BarChart) */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#147A6E]" />
              Payment Analytics
            </h3>
            <div className="flex items-center gap-4 text-[12px] font-medium text-[#334155]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#147A6E]" /> Paid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" /> Pending
              </span>
            </div>
          </div>

          {loading ? (
            <Skeleton className="h-[220px] w-full rounded-xl" />
          ) : analyticsBars.length === 0 ? (
            <div className="rounded-xl bg-[#F4F7FA] py-12 text-center text-[12.5px] text-[#475569]">
              Analytics appear once monthly invoices are generated.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analyticsBars}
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
                    width={52}
                  />
                  <Tooltip content={<PaymentAnalyticsTooltip />} cursor={{ fill: '#F1F5F9' }} />
                  <Bar
                    dataKey="paid"
                    name="Paid"
                    stackId="a"
                    fill="#147A6E"
                    maxBarSize={38}
                    radius={[0, 0, 4, 4]}
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    stackId="a"
                    fill="#F59E0B"
                    maxBarSize={38}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Payment Receipts History */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#147A6E]" />
              Payment Receipts History
            </h3>
            <div className="relative sm:w-[190px]">
              <Search className="h-3.5 w-3.5 text-[#475569] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                placeholder="Search REC- or method..."
                className="h-8 w-full rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder:text-slate-500 outline-none focus:border-[#147A6E]"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredPayments.length === 0 ? (
            <p className="text-[12.5px] text-[#475569] text-center py-8">
              {payments.length === 0
                ? 'No completed payment receipts yet.'
                : 'No receipts match your search.'}
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
              {filteredPayments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl bg-[#F4F7FA] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[#0F172A] font-mono truncate">
                        {p.receipt_no}
                      </div>
                      <div className="text-[11px] text-[#475569] truncate">
                        {formatDate(p.paid_on)} · {getReceiptMethodLabel(p)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-bold text-[13.5px] text-[#0F172A] tabular-nums">
                      {formatMoney(p.amount)}
                    </span>
                    <button
                      type="button"
                      disabled={downloadingReceiptId === p.id}
                      onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                      title="Download Receipt PDF"
                      className="h-8 w-8 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#147A6E]/40 inline-flex items-center justify-center text-[#0F766E] disabled:opacity-50"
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
        </div>
      </div>

      {/* Realistic Payment Sandbox Modal */}
      <Dialog
        open={payModalOpen}
        onOpenChange={(open) => {
          if (!processing) setPayModalOpen(open);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl border-[#EEF2F6]">
          <DialogHeader>
            <div className="flex items-center gap-2 flex-wrap pr-6">
              <DialogTitle className="flex items-center gap-2 text-[17px]">
                <Wallet className="h-5 w-5 text-[#147A6E]" /> Online Payment Sandbox
              </DialogTitle>
              <Badge className="bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] hover:bg-[#FFFBEB] text-[9.5px] font-bold tracking-wide">
                SANDBOX TEST MODE
              </Badge>
            </div>
            <DialogDescription className="text-[12px]">
              Invoice <span className="font-mono font-semibold text-[#0F172A]">{selectedInvoice?.invoice_no}</span> ·{' '}
              {formatBillingMonth(selectedInvoice?.billing_month)}
            </DialogDescription>
          </DialogHeader>

          {stepError && (simStep === 1 || simStep === 2) && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B91C1C]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{stepError}</span>
            </div>
          )}

          {simStep === 1 && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-[#F4F7FA] rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#475569]">Invoice Total</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    {formatMoney(selectedInvoice?.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Current Due Balance</span>
                  <span className="font-mono font-bold text-[#E11D48]">
                    {formatMoney(selectedDue)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-[#0F172A]">Select Payment Method</Label>
                <div className="grid grid-cols-4 gap-2">
                  {GATEWAYS.map((g) => {
                    const Icon = g.icon;
                    const active = gateway === g.id;
                    const activeStyles =
                      g.id === 'BKASH'
                        ? 'border-pink-500 bg-pink-50 text-pink-700 ring-1 ring-pink-500/30'
                        : g.id === 'NAGAD'
                          ? 'border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-500/30'
                          : 'border-[#147A6E] bg-[#E6F4F2] text-[#0F766E] ring-1 ring-[#147A6E]/30';
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setGateway(g.id);
                          setStepError('');
                        }}
                        className={`p-2.5 rounded-xl border text-center transition-all text-[11.5px] font-semibold ${
                          active ? activeStyles : 'border-[#E5EAEB] bg-white text-[#475569] hover:bg-[#F4F7FA]'
                        }`}
                      >
                        <Icon className="h-4 w-4 mx-auto mb-1" />
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pay_amount" className="text-xs font-semibold text-[#0F172A]">
                    Payment Amount (৳)
                  </Label>
                  <div className="inline-flex items-center gap-1">
                    {[
                      { id: 'FULL', label: 'Pay Full' },
                      { id: 'HALF', label: '50%' },
                      { id: 'CUSTOM', label: 'Custom' },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectAmountPreset(preset.id)}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border transition-colors ${
                          amountMode === preset.id
                            ? 'bg-[#147A6E] text-white border-[#147A6E]'
                            : 'bg-white text-[#475569] border-[#D4DCDF] hover:border-[#147A6E]/50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <Input
                  id="pay_amount"
                  type="number"
                  min="1"
                  max={selectedDue}
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => {
                    setAmountMode('CUSTOM');
                    setPayAmount(e.target.value);
                    setStepError('');
                  }}
                  className="font-mono text-sm font-bold h-10"
                />
                <div className="flex justify-between text-[11px] text-[#475569]">
                  <span>Supports full or partial payments</span>
                  <span>
                    Remaining after pay:{' '}
                    <strong className="text-[#0F172A] tabular-nums">
                      {formatMoney(remainingAfterPay)}
                    </strong>
                  </span>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPayModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleContinueToCredentials}
                  className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-[#F4F7FA] rounded-xl flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#334155] block">
                    {getGatewayLabel(gateway)}
                  </span>
                  <span className="text-[20px] font-bold font-mono text-[#0F172A]">
                    {formatMoney(payAmount)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleFillTestDetails}
                  className="px-2.5 py-1.5 rounded-lg border border-[#147A6E]/30 bg-white text-[#0F766E] font-semibold text-[11px] hover:bg-[#E6F4F2]"
                >
                  {gateway === 'CARD' ? 'Fill test card' : 'Auto-fill demo'}
                </button>
              </div>

              {(gateway === 'BKASH' || gateway === 'NAGAD') && (
                <div className="space-y-1.5">
                  <Label htmlFor="sb_wallet">{gateway === 'BKASH' ? 'bKash' : 'Nagad'} Account Number *</Label>
                  <Input
                    id="sb_wallet"
                    value={walletNumber}
                    onChange={(e) => setWalletNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="01711234501"
                    className="font-mono text-xs h-10"
                  />
                </div>
              )}

              {gateway === 'CARD' && (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="sb_card">Card Number *</Label>
                    <Input
                      id="sb_card"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="font-mono text-xs h-10"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="sb_exp">Expiry (MM/YY) *</Label>
                      <Input
                        id="sb_exp"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="12/28"
                        maxLength={5}
                        className="font-mono text-xs h-10"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="sb_cvc">CVC *</Label>
                      <Input
                        id="sb_cvc"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="424"
                        maxLength={4}
                        className="font-mono text-xs h-10"
                      />
                    </div>
                  </div>
                </div>
              )}

              {gateway === 'BANK' && (
                <div className="space-y-1.5">
                  <Label htmlFor="sb_bank">Account / EFTN Transfer Reference *</Label>
                  <Input
                    id="sb_bank"
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                    placeholder="e.g. EFTN-901245"
                    className="font-mono text-xs h-10"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="sb_otp">Verification OTP *</Label>
                  <span className="text-[11px] text-[#475569]">
                    Sandbox OTP:{' '}
                    <button
                      type="button"
                      onClick={() => setOtpCode('123456')}
                      className="font-mono font-bold text-[#147A6E] hover:underline"
                    >
                      123456
                    </button>
                  </span>
                </div>
                <Input
                  id="sb_otp"
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="font-mono text-sm tracking-[0.25em] h-10"
                />
              </div>

              <label className="flex items-center gap-2 rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] px-3 py-2 cursor-pointer text-[11.5px] text-[#475569]">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#147A6E] focus:ring-[#147A6E]"
                />
                <span>Simulate declined / failed transaction (QA test)</span>
              </label>

              <DialogFooter className="flex items-center justify-between sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setStepError('');
                    setSimStep(1);
                  }}
                  disabled={processing}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleProcessPayment}
                  disabled={processing}
                  className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Processing...
                    </>
                  ) : (
                    `Confirm & Pay ${formatMoney(payAmount)}`
                  )}
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 3 && (
            <div className="space-y-4 text-xs text-center py-2">
              <div className="h-12 w-12 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0F172A]">Payment Successful!</h3>
                <p className="text-xs text-[#475569]">
                  Receipt <span className="font-mono font-semibold">{paymentReceipt?.receipt_no}</span> has been recorded in your ledger.
                </p>
              </div>
              <div className="p-3.5 bg-[#F4F7FA] rounded-xl text-left space-y-1.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-[#475569]">Amount Paid</span>
                  <span className="font-bold text-[#10B981]">{formatMoney(payAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Payment Method</span>
                  <span className="text-[#0F172A]">{getGatewayLabel(gateway)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Remaining Due</span>
                  <span className="text-[#0F172A]">{formatMoney(paymentReceipt?.remaining_due)}</span>
                </div>
              </div>
              <DialogFooter className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:space-x-0">
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    !paymentReceipt?.payment?.id ||
                    downloadingReceiptId === paymentReceipt?.payment?.id
                  }
                  onClick={() =>
                    handleDownloadReceiptPdf(
                      paymentReceipt?.payment?.id,
                      paymentReceipt?.receipt_no
                    )
                  }
                  className="gap-1.5 border-[#147A6E]/30 text-[#0F766E] rounded-xl"
                >
                  {downloadingReceiptId === paymentReceipt?.payment?.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Download Receipt PDF
                </Button>
                <Button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl"
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 4 && (
            <div className="space-y-4 text-xs text-center py-2">
              <div className="h-12 w-12 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
                <XCircle className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0F172A]">Payment Declined (Simulated)</h3>
                <p className="text-xs text-[#475569]">
                  No funds were recorded and your invoice balance remains unchanged at{' '}
                  <strong className="text-[#0F172A]">{formatMoney(selectedDue)}</strong>.
                </p>
              </div>
              <DialogFooter className="grid grid-cols-2 gap-2 sm:space-x-0">
                <Button type="button" variant="outline" onClick={() => setPayModalOpen(false)}>
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setSimulateFailure(false);
                    setSimStep(2);
                  }}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl"
                >
                  Try Again
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Inline Invoice Breakdown Modal */}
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
              <div className="border border-[#EEF2F6] rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4F7FA] border-b border-[#EEF2F6] text-[10px] font-bold uppercase text-[#334155]">
                      <th className="px-3 py-2">Charge</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {breakdownInvoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2">
                          <span className="font-medium text-[#0F172A] block">{item.description}</span>
                          <span className="text-[10px] text-[#475569]">
                            {formatHumanLabel(item.item_type)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#475569]">
                          {Number(item.quantity || 0).toFixed(0)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#475569]">
                          {formatMoney(item.unit_price)}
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
                No itemized lines attached. Download the PDF statement for details.
              </p>
            )}

            <div className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#475569]">Total Invoiced</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatMoney(breakdownInvoice?.total)}
                </span>
              </div>
              {Number(breakdownInvoice?.late_fee || 0) > 0 && (
                <div className="flex justify-between text-[#D63333]">
                  <span>Late Fee</span>
                  <span className="tabular-nums">+{formatMoney(breakdownInvoice.late_fee)}</span>
                </div>
              )}
              {Number(breakdownInvoice?.discount || 0) > 0 && (
                <div className="flex justify-between text-[#059669]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatMoney(breakdownInvoice.discount)}</span>
                </div>
              )}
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
              disabled={downloadingInvoiceId === breakdownInvoice?.id}
              className="border-[#E2E8F0] rounded-xl"
              onClick={() =>
                breakdownInvoice &&
                handleDownloadPdf(breakdownInvoice.id, breakdownInvoice.invoice_no)
              }
            >
              {downloadingInvoiceId === breakdownInvoice?.id ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 mr-1.5" />
              )}
              PDF
            </Button>
            {breakdownInvoice &&
              Number(breakdownInvoice.total) - Number(breakdownInvoice.paid_amount) > 0 &&
              breakdownInvoice.status !== 'CANCELLED' && (
                <Button
                  type="button"
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl"
                  onClick={() => {
                    const inv = breakdownInvoice;
                    setBreakdownInvoice(null);
                    handleOpenPayModal(inv);
                  }}
                >
                  <CreditCard className="h-3.5 w-3.5 mr-1.5" /> Pay Now
                </Button>
              )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
