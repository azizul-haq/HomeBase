import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
import { toast } from 'sonner';
import {
  CreditCard,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Smartphone,
  Wallet,
  Eye,
  Landmark,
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

export default function TenantInvoicesPage() {
  const { isBn } = useWorkspaceLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const outletContext = useOutletContext() || {};
  const [activeTab, setActiveTab] = useState('bills');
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
      return `${inv.id || ''} ${inv.invoice_no || ''} ${formatBillingMonth(inv.billing_month)} ${inv.status || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [invoices, invoiceSearch, invoiceStatusFilter]);

  const filteredPayments = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) =>
      `${p.id || ''} ${p.receipt_no || ''} ${p.invoice_no || ''} ${p.reference_no || ''} ${getReceiptMethodLabel(p)} ${formatDate(p.paid_on)}`
        .toLowerCase()
        .includes(q)
    );
  }, [payments, receiptSearch]);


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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <KpiCard
            label={isBn ? 'মোট বিল' : 'TOTAL BILLED'}
            value={formatMoney(summary.totalBilled)}
            subtitle={
              isBn
                ? `${summary.invoiceCount}টি মাসিক বিল`
                : `${summary.invoiceCount} monthly bill(s)`
            }
            icon={Wallet}
            accent="teal"
          />
          <KpiCard
            label={isBn ? 'মোট পরিশোধ' : 'AMOUNT PAID'}
            value={formatMoney(summary.totalPaid)}
            subtitle={isBn ? `${summary.settledPct}% পরিশোধিত` : `${summary.settledPct}% settled`}
            icon={CheckCircle2}
            accent="slate"
          />
          <KpiCard
            label={isBn ? 'বর্তমান বকেয়া' : 'PENDING DUE'}
            value={formatMoney(summary.pendingDue)}
            subtitle={
              summary.nextUnpaid
                ? isBn
                  ? `শেষ তারিখ ${formatDate(summary.nextUnpaid.due_date)}`
                  : `Due ${formatDate(summary.nextUnpaid.due_date)}`
                : isBn
                  ? 'সব বিল পরিশোধিত'
                  : 'All dues cleared'
            }
            icon={AlertCircle}
            accent={summary.pendingDue > 0 ? 'rose' : 'teal'}
          />
        </div>
      )}

      {/* 2. Clean 2-Tab Navigation */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bills'}
            onClick={() => setActiveTab('bills')}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'bills'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'মাসিক বিল' : 'Monthly Bills'}
            {activeTab === 'bills' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'receipts'}
            onClick={() => setActiveTab('receipts')}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'receipts'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'পেমেন্ট রশিদ' : 'Payment Receipts'}
            {activeTab === 'receipts' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
        </div>
      </div>

      {activeTab === 'bills' ? (
        /* Tab 1: Monthly Bills (8 cols) + Clean Quick Pay Card (4 cols) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Monthly Bills Table */}
          <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[#0D1828] shrink-0">
                {isBn ? 'মাসিক বিল ও বকেয়া' : 'Monthly Bills'}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none sm:w-[190px]">
                  <Search className="h-3.5 w-3.5 text-[#687282] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    placeholder={isBn ? 'মাস বা বিল নম্বর...' : 'Search month or bill...'}
                    className="h-8 w-full rounded-xl border border-[#CBD5E1] bg-white pl-8 pr-3 text-[12.5px] text-[#0D1828] placeholder:text-[#687282] outline-none focus:border-[#123B36]"
                  />
                </div>
                <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold">
                  {[
                    { id: 'ALL', label: isBn ? 'সব' : 'All' },
                    { id: 'UNPAID', label: isBn ? 'বকেয়া' : 'Unpaid' },
                    { id: 'PAID', label: isBn ? 'পরিশোধিত' : 'Paid' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInvoiceStatusFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-lg transition-colors ${
                        invoiceStatusFilter === tab.id
                          ? 'bg-white text-[#0D1828] shadow-xs'
                          : 'text-[#687282] hover:text-[#0D1828]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop Table — Clean Separate Columns */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                    <th className="px-5 py-3">{isBn ? 'বিল নম্বর' : 'Invoice ID'}</th>
                    <th className="px-4 py-3">{isBn ? 'মাস' : 'Month'}</th>
                    <th className="px-4 py-3">{isBn ? 'শেষ তারিখ' : 'Due Date'}</th>
                    <th className="px-4 py-3 text-right">{isBn ? 'পরিমাণ' : 'Amount'}</th>
                    <th className="px-4 py-3">{isBn ? 'অবস্থা' : 'Status'}</th>
                    <th className="px-5 py-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {loading ? (
                    [...Array(4)].map((_, i) => (
                      <tr key={i}>
                        <td colSpan={6} className="px-5 py-3.5">
                          <Skeleton className="h-7 w-full rounded-lg" />
                        </td>
                      </tr>
                    ))
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#687282]">
                        {invoices.length === 0
                          ? isBn
                            ? 'এখনো কোনো মাসিক বিল তৈরি হয়নি।'
                            : 'No monthly bills generated yet.'
                          : isBn
                            ? 'আপনার খোঁজের সাথে কোনো বিল মেলেনি।'
                            : 'No bills match your search or filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                      return (
                        <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#0D1828] whitespace-nowrap">
                            {inv.invoice_no}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#0D1828] whitespace-nowrap">
                            {formatBillingMonth(inv.billing_month)}
                          </td>
                          <td className="px-4 py-3 text-[#475565] whitespace-nowrap">
                            {formatDate(inv.due_date)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="font-semibold text-[#0D1828] tabular-nums">
                              {formatMoney(inv.total)}
                            </div>
                            {due > 0 && Number(inv.paid_amount) > 0 && (
                              <div className="text-[11.5px] text-amber-600 font-medium tabular-nums">
                                {isBn ? 'বকেয়া' : 'Due'} {formatMoney(due)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setBreakdownInvoice(inv)}
                                title={isBn ? 'বিলের বিবরণ দেখুন' : 'View breakdown'}
                                className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475565] hover:text-[#0D1828] transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                                disabled={downloadingInvoiceId === inv.id}
                                title={isBn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
                                className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475565] hover:text-[#0D1828] disabled:opacity-50 transition-colors"
                              >
                                {downloadingInvoiceId === inv.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {due > 0 && inv.status !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPayModal(inv)}
                                  className="h-8 px-3 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12px] font-semibold inline-flex items-center transition-colors"
                                >
                                  {isBn ? 'পরিশোধ' : 'Pay'}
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
                <div className="py-6 text-center text-[13px] text-[#687282]">
                  {invoices.length === 0
                    ? isBn
                      ? 'এখনো কোনো মাসিক বিল তৈরি হয়নি।'
                      : 'No monthly bills generated yet.'
                    : isBn
                      ? 'কোনো বিল মেলেনি।'
                      : 'No bills match your search or filter.'}
                </div>
              ) : (
                filteredInvoices.map((inv) => {
                  const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                  return (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[14px] font-semibold text-[#0D1828]">
                            {formatBillingMonth(inv.billing_month)}
                          </div>
                          <div className="text-[11.5px] text-[#687282] font-mono">
                            {inv.invoice_no} · Due {formatDate(inv.due_date)}
                          </div>
                        </div>
                        <StatusBadge status={inv.status} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] text-center text-[12px]">
                        <div>
                          <div className="text-[10.5px] uppercase text-[#687282]">
                            {isBn ? 'মোট' : 'Total'}
                          </div>
                          <div className="font-semibold text-[#0D1828] tabular-nums">
                            {formatMoney(inv.total)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] uppercase text-[#687282]">
                            {isBn ? 'জমা' : 'Paid'}
                          </div>
                          <div className="font-semibold text-emerald-600 tabular-nums">
                            {formatMoney(inv.paid_amount)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] uppercase text-[#687282]">
                            {isBn ? 'বকেয়া' : 'Balance'}
                          </div>
                          <div className="font-bold text-[#0D1828] tabular-nums">
                            {formatMoney(due)}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {due > 0 && inv.status !== 'CANCELLED' && (
                          <Button
                            size="sm"
                            className="w-full h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-xs font-semibold gap-1.5"
                            onClick={() => handleOpenPayModal(inv)}
                          >
                            <CreditCard className="h-3.5 w-3.5" /> {isBn ? 'এখনই পরিশোধ' : 'Pay Now'}
                          </Button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0] bg-white"
                            onClick={() => setBreakdownInvoice(inv)}
                          >
                            <Eye className="h-3.5 w-3.5" /> {isBn ? 'বিবরণ' : 'Details'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={downloadingInvoiceId === inv.id}
                            className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0] bg-white text-[#0D1828]"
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

            <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="text-[#687282]">
                {isBn
                  ? `মোট ${invoices.length}টির মধ্যে ${filteredInvoices.length}টি দেখানো হচ্ছে`
                  : `Showing ${filteredInvoices.length} of ${invoices.length} bill(s)`}
              </span>
              <span className="text-[#687282]">
                {isBn ? 'মোট বকেয়া:' : 'Pending Balance:'}{' '}
                <strong className="text-[#0D1828] tabular-nums">
                  {formatMoney(summary.pendingDue)}
                </strong>
              </span>
            </div>
          </section>

          {/* Right: Clean Quick Pay Card */}
          <aside className="lg:col-span-4">
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
                <h3 className="text-[15px] font-semibold text-[#0D1828]">
                  {isBn ? 'অনলাইন পেমেন্ট' : 'Quick Pay'}
                </h3>
              </div>

              <div className="p-5 space-y-4">
                {summary.nextUnpaid ? (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#687282]">{isBn ? 'বিল নম্বর' : 'Invoice ID'}</span>
                      <span className="font-mono text-[12.5px] font-semibold text-[#0D1828]">
                        {summary.nextUnpaid.invoice_no}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#687282]">{isBn ? 'বিলের মাস' : 'Billing Month'}</span>
                      <span className="font-semibold text-[#0D1828]">
                        {formatBillingMonth(summary.nextUnpaid.billing_month)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#687282]">{isBn ? 'শেষ তারিখ' : 'Due Date'}</span>
                      <span className="font-medium text-[#334153]">
                        {formatDate(summary.nextUnpaid.due_date)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[14px] pt-2.5 border-t border-[#E2E8F0]">
                      <span className="font-medium text-[#334153]">
                        {isBn ? 'বকেয়া পরিমাণ' : 'Amount Due'}
                      </span>
                      <span className="font-bold text-rose-600 tabular-nums">
                        {formatMoney(
                          Number(summary.nextUnpaid.total) - Number(summary.nextUnpaid.paid_amount)
                        )}
                      </span>
                    </div>
                    <Button
                      className="w-full h-10 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13px] font-semibold gap-1.5 mt-1"
                      onClick={() => handleOpenPayModal(summary.nextUnpaid)}
                    >
                      <CreditCard className="h-4 w-4 text-[#5EEAD4]" />
                      {isBn ? 'এখনই পরিশোধ করুন' : 'Pay Now'}
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-5 text-center space-y-1.5">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 mx-auto" />
                    <p className="text-[14px] font-semibold text-[#0D1828]">
                      {isBn ? 'সব বিল পরিশোধিত' : 'All caught up'}
                    </p>
                    <p className="text-[12.5px] text-[#687282]">
                      {isBn
                        ? 'বর্তমানে আপনার কোনো বকেয়া বিল নেই।'
                        : 'You have no unpaid bills right now.'}
                    </p>
                  </div>
                )}

                <div className="space-y-2.5">
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                    {isBn ? 'পেমেন্ট মাধ্যম' : 'Pay with'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {GATEWAYS.map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!summary.nextUnpaid}
                          onClick={() =>
                            summary.nextUnpaid && handleOpenPayModal(summary.nextUnpaid, m.id)
                          }
                          className="rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#123B36]/40 px-3 py-2.5 flex items-center gap-2 text-[13px] font-semibold text-[#0D1828] transition-colors disabled:opacity-50 disabled:hover:bg-white"
                        >
                          <Icon className="h-4 w-4 text-[#475565] shrink-0" />
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      ) : (
        /* Tab 2: Full-Width Clean Payment Receipts Table */
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="text-[15px] font-semibold text-[#0D1828]">
              {isBn ? 'পেমেন্ট রশিদসমূহ' : 'Payment Receipts'}
            </h2>
            <div className="relative sm:w-[240px] shrink-0">
              <Search className="h-3.5 w-3.5 text-[#687282] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                placeholder={isBn ? 'রশিদ, বিল বা ট্রানজেকশন ID...' : 'Search receipt, invoice, or ref ID...'}
                className="h-9 w-full rounded-xl border border-[#CBD5E1] bg-white pl-8 pr-3 text-[13px] text-[#0D1828] placeholder:text-[#687282] outline-none focus:border-[#123B36]"
              />
            </div>
          </div>

          {/* Desktop Receipts Table — Clean Separate Columns */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                  <th className="px-5 py-3">{isBn ? 'রশিদ নম্বর' : 'Receipt No'}</th>
                  <th className="px-4 py-3">{isBn ? 'বিল নম্বর' : 'Invoice ID'}</th>
                  <th className="px-4 py-3">{isBn ? 'ট্রানজেকশন ID' : 'Transaction ID'}</th>
                  <th className="px-4 py-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="px-4 py-3">{isBn ? 'মাধ্যম' : 'Method'}</th>
                  <th className="px-4 py-3 text-right">{isBn ? 'পরিমাণ' : 'Amount'}</th>
                  <th className="px-5 py-3 text-right">{isBn ? 'রশিদ PDF' : 'Receipt'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {loading ? (
                  [...Array(3)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="px-5 py-3.5">
                        <Skeleton className="h-7 w-full rounded-lg" />
                      </td>
                    </tr>
                  ))
                ) : filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-[#687282]">
                      {payments.length === 0
                        ? isBn
                          ? 'এখনো কোনো পেমেন্ট রশিদ তৈরি হয়নি।'
                          : 'No payment receipts yet.'
                        : isBn
                          ? 'আপনার খোঁজের সাথে কোনো রশিদ মেলেনি।'
                          : 'No receipts match your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#0D1828] whitespace-nowrap">
                        {p.receipt_no}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-[#334153] whitespace-nowrap">
                        {p.invoice_no || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-[#687282] whitespace-nowrap">
                        {p.reference_no || '—'}
                      </td>
                      <td className="px-4 py-3 text-[#475565] whitespace-nowrap">
                        {formatDate(p.paid_on)}
                      </td>
                      <td className="px-4 py-3 text-[#334153] whitespace-nowrap">
                        {getReceiptMethodLabel(p)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0D1828] tabular-nums whitespace-nowrap">
                        {formatMoney(p.amount)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={downloadingReceiptId === p.id}
                          onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[12.5px] font-semibold text-[#334153] hover:text-[#0D1828] disabled:opacity-50 transition-colors"
                        >
                          {downloadingReceiptId === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Receipts */}
          <div className="md:hidden p-4 space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)
            ) : filteredPayments.length === 0 ? (
              <p className="text-[13px] text-[#687282] text-center py-6">
                {payments.length === 0
                  ? isBn
                    ? 'এখনো কোনো পেমেন্ট রশিদ নেই।'
                    : 'No payment receipts yet.'
                  : isBn
                    ? 'কোনো রশিদ মেলেনি।'
                    : 'No receipts match your search.'}
              </p>
            ) : (
              filteredPayments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] font-semibold text-[#0D1828] truncate">
                      {p.receipt_no}
                    </div>
                    <div className="text-[12px] text-[#687282] truncate mt-0.5">
                      {formatDate(p.paid_on)} · {getReceiptMethodLabel(p)}
                      {p.invoice_no ? ` · ${p.invoice_no}` : ''}
                    </div>
                    {p.reference_no && (
                      <div className="font-mono text-[11px] text-[#687282] truncate mt-0.5">
                        Ref: {p.reference_no}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-bold text-[13.5px] text-[#0D1828] tabular-nums">
                      {formatMoney(p.amount)}
                    </span>
                    <button
                      type="button"
                      disabled={downloadingReceiptId === p.id}
                      onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                      title={isBn ? 'রশিদ PDF ডাউনলোড' : 'Download Receipt PDF'}
                      className="h-8 w-8 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475565] disabled:opacity-50"
                    >
                      {downloadingReceiptId === p.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Realistic Payment Sandbox Modal */}
      <Dialog
        open={payModalOpen}
        onOpenChange={(open) => {
          if (!processing) setPayModalOpen(open);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl border-[#E5E7EB]">
          <DialogHeader>
            <div className="flex items-center gap-2 flex-wrap pr-6">
              <DialogTitle className="flex items-center gap-2 text-[17px]">
                <Wallet className="h-5 w-5 text-[#0F766E]" /> Online Payment Sandbox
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
              <div className="p-3.5 bg-[#F3F4F6] rounded-xl space-y-1.5">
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
                          : 'border-[#0F766E] bg-[#F3F4F6] text-[#0F172A] ring-1 ring-[#0F766E]/30';
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setGateway(g.id);
                          setStepError('');
                        }}
                        className={`p-2.5 rounded-xl border text-center transition-all text-[11.5px] font-semibold ${
                          active ? activeStyles : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F3F4F6]'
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
                            ? 'bg-[#0E2620] text-white border-[#0F766E]'
                            : 'bg-white text-[#475569] border-[#E5E7EB] hover:border-[#0F766E]/50'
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
                  className="gap-1.5 bg-[#0E2620] hover:bg-[#173B32] text-white"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-[#F3F4F6] rounded-xl flex items-center justify-between gap-2">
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
                  className="px-2.5 py-1.5 rounded-lg border border-[#0F766E]/30 bg-white text-[#0F172A] font-semibold text-[11px] hover:bg-[#F3F4F6]"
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
                      className="font-mono font-bold text-[#0F766E] hover:underline"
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

              <label className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 cursor-pointer text-[11.5px] text-[#475569]">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#0F766E] focus:ring-[#0F766E]"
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
                  className="gap-1.5 bg-[#0E2620] hover:bg-[#173B32] text-white"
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
              <div className="p-3.5 bg-[#F3F4F6] rounded-xl text-left space-y-1.5 font-mono text-xs">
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
                  className="gap-1.5 border-[#0F766E]/30 text-[#0F172A] rounded-xl"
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
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white rounded-xl"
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
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white rounded-xl"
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
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl border-[#E5E7EB]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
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
              <div className="border border-[#E5E7EB] rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F3F4F6] border-b border-[#E5E7EB] text-[10px] font-bold uppercase text-[#334155]">
                      <th className="px-3 py-2">Charge</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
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

            <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-3.5 space-y-1.5">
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
              <div className="flex justify-between pt-1.5 border-t border-[#E5E7EB] text-[13px] font-bold text-[#0F172A]">
                <span>Balance Due</span>
                <span className="tabular-nums text-[#0F172A]">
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

          <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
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
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white rounded-xl"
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
