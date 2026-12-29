import React, { useState, useEffect, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '@/api/axios';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { formatDate, formatMoney, formatPaymentMethod, formatHumanLabel } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
  QrCode,
  TrendingUp,
  Clock,
} from 'lucide-react';

function getMonthShort(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val).slice(0, 7);
  return d.toLocaleDateString('en-US', { month: 'short' });
}

const SUPPORTED_METHODS = [
  { id: 'BKASH', label: 'bKash Wallet' },
  { id: 'NAGAD', label: 'Nagad Wallet' },
  { id: 'BANK', label: 'Bank Transfer' },
  { id: 'BANK', label: 'Debit / Credit Card' },
];

export default function TenantInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Mock Payment Gateway Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [gateway, setGateway] = useState('BKASH');
  const [payAmount, setPayAmount] = useState('');
  const [simStep, setSimStep] = useState(1);
  const [mobileNumber, setMobileNumber] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [breakdownInvoice, setBreakdownInvoice] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, payRes] = await Promise.all([
        api.get('/portal/invoices'),
        api.get('/portal/payments'),
      ]);
      const invList = invRes.data?.data || invRes.data || [];
      const payList = payRes.data?.data || payRes.data || [];
      setInvoices(Array.isArray(invList) ? invList : []);
      setPayments(Array.isArray(payList) ? payList : []);
    } catch (err) {
      console.error('Failed to load invoices:', err);
      toast.error('Failed to load billing history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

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
      invoiceCount: activeInvs.length,
    };
  }, [invoices]);

  const analyticsBars = useMemo(() => {
    return [...invoices]
      .filter((i) => i.status !== 'CANCELLED')
      .sort((a, b) => new Date(b.billing_month) - new Date(a.billing_month))
      .slice(0, 6)
      .reverse()
      .map((inv) => {
        const tot = Number(inv.total) || 0;
        const pd = Number(inv.paid_amount) || 0;
        const paidPct = tot > 0 ? Math.min(100, Math.round((pd / tot) * 100)) : 0;
        return {
          id: inv.id,
          month: getMonthShort(inv.billing_month),
          paidPct,
          pendingPct: 100 - paidPct,
          total: tot,
          paid: pd,
        };
      });
  }, [invoices]);

  const handleDownloadPdf = async (id, invoiceNo) => {
    let url = null;
    try {
      toast.info('Generating PDF statement...');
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
      toast.error('Could not download PDF invoice');
    } finally {
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const handleDownloadReceiptPdf = async (paymentId, receiptNo) => {
    let url = null;
    try {
      toast.info('Generating receipt PDF...');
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
      toast.error('Could not download receipt PDF');
    } finally {
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  const handleOpenPayModal = (inv, preferredGateway = 'BKASH') => {
    if (!inv) return;
    setSelectedInvoice(inv);
    setPayAmount(String(Number(inv.total) - Number(inv.paid_amount)));
    setGateway(preferredGateway);
    setSimStep(1);
    setMobileNumber('');
    setPinCode('');
    setPayModalOpen(true);
  };

  const handleProcessPayment = async () => {
    try {
      setProcessing(true);
      const payload = {
        invoice_id: selectedInvoice.id,
        amount: Number(payAmount),
        gateway,
        reference_no: `${gateway}-SIM-${Date.now().toString().slice(-6)}`,
      };
      const res = await api.post('/portal/pay-mock', payload);
      setPaymentReceipt(res.data?.data || res.data);
      setSimStep(3);
      toast.success('Payment completed successfully!');
      fetchData();
    } catch (err) {
      console.error('Payment failed:', err);
      toast.error(err.response?.data?.message || 'Payment processing failed');
    } finally {
      setProcessing(false);
    }
  };

  const qrValue =
    typeof window !== 'undefined' ? `${window.location.origin}/portal/invoices` : '/portal/invoices';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#0F172A] tracking-tight">
          Bills &amp; Finance
        </h1>
        <p className="text-[13px] text-[#64748B] mt-0.5">
          Review monthly rental invoices, pay dues online, and download official PDF receipts.
        </p>
      </div>

      {/* 1. Top 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#64748B]">Total Billed</span>
            <Wallet className="h-4.5 w-4.5 text-[#147A6E]" />
          </div>
          <div className="mt-2.5 text-[28px] font-bold text-[#0F172A] tabular-nums leading-tight">
            {formatMoney(summary.totalBilled)}
          </div>
          <p className="mt-1 text-[12px] text-[#64748B]">
            {summary.invoiceCount} invoice(s) recorded
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#64748B]">Amount Paid</span>
            <CheckCircle2 className="h-4.5 w-4.5 text-[#10B981]" />
          </div>
          <div className="mt-2.5 text-[28px] font-bold text-[#10B981] tabular-nums leading-tight">
            {formatMoney(summary.totalPaid)}
          </div>
          <p className="mt-1 text-[12px] text-[#64748B]">{summary.settledPct}% settled</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#64748B]">Pending Due</span>
            <AlertCircle className="h-4.5 w-4.5 text-[#F59E0B]" />
          </div>
          <div className="mt-2.5 text-[28px] font-bold text-[#F59E0B] tabular-nums leading-tight">
            {formatMoney(summary.pendingDue)}
          </div>
          <p className="mt-1 text-[12px] text-[#64748B]">
            {summary.nextUnpaid
              ? `Next due ${formatDate(summary.nextUnpaid.due_date)}`
              : 'All dues cleared'}
          </p>
        </div>
      </div>

      {/* 2. Asymmetric 8/4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Monthly Invoices & Dues */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EEF2F6] flex items-center justify-between gap-2">
            <h2 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#147A6E]" />
              Monthly Invoices &amp; Dues
            </h2>
            {summary.nextUnpaid && (
              <Button
                size="sm"
                onClick={() => handleOpenPayModal(summary.nextUnpaid)}
                className="h-8 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs gap-1.5"
              >
                <CreditCard className="h-3.5 w-3.5" /> Pay Earliest Due
              </Button>
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F4F7FA] border-b border-[#EEF2F6] text-[10px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#64748B]">
                      Loading invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#64748B]">
                      No invoices generated for your account yet.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const due = Number(inv.total) - Number(inv.paid_amount);
                    return (
                      <tr key={inv.id} className="hover:bg-[#F4F7FA]/60 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-bold text-[#0F766E]">
                            {inv.invoice_no}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            Due {formatDate(inv.due_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#334155] whitespace-nowrap">
                          {formatDate(inv.billing_month)}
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
                              title="Download Invoice PDF"
                              className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F4F7FA] inline-flex items-center justify-center text-[#0F766E]"
                            >
                              <Download className="h-3.5 w-3.5" />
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
              <div className="py-6 text-center text-xs text-[#64748B]">Loading invoices...</div>
            ) : invoices.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                No invoices generated for your account yet.
              </div>
            ) : (
              invoices.map((inv) => {
                const due = Number(inv.total) - Number(inv.paid_amount);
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
                        <div className="text-[11px] text-[#64748B]">
                          {formatDate(inv.billing_month)} · Due {formatDate(inv.due_date)}
                        </div>
                      </div>
                      <StatusBadge status={inv.status} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EEF2F6] text-center text-[11.5px]">
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Total</div>
                        <div className="font-semibold text-[#0F172A] tabular-nums">
                          {formatMoney(inv.total)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Paid</div>
                        <div className="font-semibold text-[#10B981] tabular-nums">
                          {formatMoney(inv.paid_amount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Balance</div>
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
                          <CreditCard className="h-3.5 w-3.5" /> Pay Now (bKash / Nagad)
                        </Button>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0]"
                          onClick={() => setBreakdownInvoice(inv)}
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg text-xs gap-1 border-[#E2E8F0] text-[#0F766E]"
                          onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-5 py-3.5 bg-[#F4F7FA] border-t border-[#EEF2F6] flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="text-[#64748B]">
              Pending Balance:{' '}
              <strong className="text-[#0F172A] tabular-nums">
                {formatMoney(summary.pendingDue)}
              </strong>
            </span>
            {summary.nextUnpaid && (
              <Button
                size="sm"
                onClick={() => handleOpenPayModal(summary.nextUnpaid)}
                className="h-8 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs font-semibold"
              >
                Pay Pending Due
              </Button>
            )}
          </div>
        </div>

        {/* Right: Quick Pay Guide/QR + Supported Payment Methods */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 text-center space-y-3">
            <h3 className="text-[14.5px] font-bold text-[#0F172A] flex items-center justify-center gap-2">
              <QrCode className="h-4 w-4 text-[#147A6E]" />
              Quick Pay Guide
            </h3>
            <div className="inline-flex rounded-2xl border border-[#EEF2F6] bg-[#F4F7FA] p-4">
              <QRCodeSVG
                value={qrValue}
                size={112}
                fgColor="#122D2D"
                bgColor="#F4F7FA"
                level="M"
              />
            </div>
            <p className="text-[12px] text-[#64748B]">
              Scan to open your Resident Billing Portal or pay your earliest due invoice directly.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
            <h3 className="text-[14.5px] font-bold text-[#0F172A]">Supported Payment Methods</h3>
            <div className="space-y-2">
              {SUPPORTED_METHODS.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  disabled={!summary.nextUnpaid}
                  onClick={() => summary.nextUnpaid && handleOpenPayModal(summary.nextUnpaid, m.id)}
                  className="w-full rounded-xl bg-[#F4F7FA] hover:bg-[#E6F4F2]/70 px-3.5 py-2.5 flex items-center justify-between text-[13px] font-medium text-[#0F172A] transition-colors disabled:opacity-70 disabled:hover:bg-[#F4F7FA]"
                >
                  <span>{m.label}</span>
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom 2-Column Split: Payment Analytics + Payment Receipts History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Payment Analytics */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
          <h3 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#147A6E]" />
            Payment Analytics
          </h3>

          {analyticsBars.length === 0 ? (
            <div className="rounded-xl bg-[#F4F7FA] py-12 text-center text-[12.5px] text-[#64748B]">
              Analytics appear once monthly invoices are generated.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2">
                {analyticsBars.map((bar) => (
                  <div key={bar.id} className="flex flex-col items-center gap-2">
                    <div className="w-full h-32 rounded-xl bg-[#EAECEF] overflow-hidden flex flex-col justify-end">
                      {bar.pendingPct > 0 && bar.paidPct === 0 ? (
                        <div className="w-full h-full bg-[#E8D8BC]" />
                      ) : (
                        <>
                          {bar.pendingPct > 0 && (
                            <div
                              className="w-full bg-[#E8D8BC]/60"
                              style={{ height: `${bar.pendingPct}%` }}
                            />
                          )}
                          {bar.paidPct > 0 && (
                            <div
                              className="w-full bg-[#10B981] rounded-t-md"
                              style={{ height: `${bar.paidPct}%` }}
                            />
                          )}
                        </>
                      )}
                    </div>
                    <span className="text-[11.5px] font-medium text-[#64748B]">{bar.month}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-5 text-[12px] text-[#475569] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Paid
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E8D8BC]" /> Pending
                </span>
              </div>
            </>
          )}
        </div>

        {/* Payment Receipts History */}
        <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15.5px] font-bold text-[#0F172A] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#147A6E]" />
              Payment Receipts History
            </h3>
            <span className="text-[11.5px] font-medium text-[#64748B]">
              {payments.length} receipt(s)
            </span>
          </div>

          {loading ? (
            <p className="text-[12.5px] text-[#64748B] text-center py-8">Loading receipts...</p>
          ) : payments.length === 0 ? (
            <p className="text-[12.5px] text-[#64748B] text-center py-8">
              No completed payment receipts yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {payments.map((p) => (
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
                      <div className="text-[11px] text-[#64748B] truncate">
                        {formatDate(p.paid_on)} · {formatPaymentMethod(p.method)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-bold text-[13.5px] text-[#0F172A] tabular-nums">
                      {formatMoney(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                      title="Download Receipt PDF"
                      className="h-8 w-8 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#147A6E]/40 inline-flex items-center justify-center text-[#0F766E]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Online Payment Gateway Modal */}
      <Dialog open={payModalOpen} onOpenChange={setPayModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#EEF2F6]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#147A6E]" /> Online Payment Gateway
            </DialogTitle>
            <DialogDescription>
              Pay invoice #{selectedInvoice?.invoice_no} securely via mobile banking or card.
            </DialogDescription>
          </DialogHeader>

          {simStep === 1 && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-[#F4F7FA] rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Invoice Total:</span>
                  <span className="font-mono font-semibold">{formatMoney(selectedInvoice?.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Current Due Balance:</span>
                  <span className="font-mono font-bold text-[#F43F5E]">
                    {formatMoney(Number(selectedInvoice?.total) - Number(selectedInvoice?.paid_amount))}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold">Select Payment Method</Label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setGateway('BKASH')}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      gateway === 'BKASH'
                        ? 'border-pink-500 bg-pink-50 text-pink-700 font-bold ring-2 ring-pink-500/20'
                        : 'border-[#EEF2F6] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 mx-auto mb-1 text-pink-600" />
                    bKash
                  </button>
                  <button
                    type="button"
                    onClick={() => setGateway('NAGAD')}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      gateway === 'NAGAD'
                        ? 'border-orange-500 bg-orange-50 text-orange-700 font-bold ring-2 ring-orange-500/20'
                        : 'border-[#EEF2F6] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 mx-auto mb-1 text-orange-600" />
                    Nagad
                  </button>
                  <button
                    type="button"
                    onClick={() => setGateway('BANK')}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      gateway === 'BANK'
                        ? 'border-[#147A6E] bg-[#E6F4F2] text-[#0F766E] font-bold ring-2 ring-[#147A6E]/20'
                        : 'border-[#EEF2F6] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    <CreditCard className="h-5 w-5 mx-auto mb-1 text-[#147A6E]" />
                    Bank / Card
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay_amount">Payment Amount (৳)</Label>
                <Input
                  id="pay_amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="font-mono text-sm font-bold"
                />
                <p className="text-[11px] text-[#64748B]">
                  You can pay the full amount or make a partial payment.
                </p>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPayModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => setSimStep(2)}
                  disabled={!payAmount || Number(payAmount) <= 0}
                  className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-[#F4F7FA] rounded-xl text-center space-y-1">
                <Badge variant="outline" className="text-[10px] uppercase font-bold">
                  {gateway} Mock Gateway
                </Badge>
                <p className="text-2xl font-bold font-mono text-[#0F172A] mt-1">
                  {formatMoney(payAmount)}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Simulated sandbox transaction. No real money will be debited.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label>
                    {gateway === 'BANK'
                      ? 'Account / Card Number'
                      : `${formatPaymentMethod(gateway)} Wallet Number`}
                  </Label>
                  <Input
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder={gateway === 'BANK' ? 'Enter account or card number' : '017XXXXXXXX'}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Simulated PIN / OTP</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="Enter 4-digit PIN"
                    className="font-mono text-xs tracking-widest"
                  />
                </div>
              </div>

              <DialogFooter className="flex items-center justify-between sm:justify-between">
                <Button type="button" variant="ghost" onClick={() => setSimStep(1)} disabled={processing}>
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleProcessPayment}
                  disabled={processing}
                  className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
                  {processing ? 'Processing...' : 'Confirm & Pay'}
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 3 && (
            <div className="space-y-4 text-xs text-center py-4">
              <div className="h-12 w-12 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0F172A]">Payment Successful!</h3>
                <p className="text-xs text-[#64748B]">
                  Receipt #{paymentReceipt?.receipt_no} has been recorded in your ledger.
                </p>
              </div>
              <div className="p-3.5 bg-[#F4F7FA] rounded-xl text-left space-y-1 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Amount Paid:</span>
                  <span className="font-bold text-[#10B981]">{formatMoney(payAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Method:</span>
                  <span>Online Payment ({formatPaymentMethod(gateway)})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Remaining Due:</span>
                  <span>{formatMoney(paymentReceipt?.remaining_due)}</span>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => setPayModalOpen(false)}
                  className="w-full bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl"
                >
                  Done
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
            <DialogDescription className="text-[12px] text-[#64748B]">
              {breakdownInvoice?.building_name} · Unit {breakdownInvoice?.unit_no} · Month{' '}
              {String(breakdownInvoice?.billing_month || '').slice(0, 7)}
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
                      <th className="px-3 py-2 text-right">Rate</th>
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
              <p className="text-[#64748B] text-center py-4">
                No itemized lines attached. Download the PDF statement for details.
              </p>
            )}

            <div className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Invoiced</span>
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
              className="border-[#E2E8F0] rounded-xl"
              onClick={() =>
                breakdownInvoice &&
                handleDownloadPdf(breakdownInvoice.id, breakdownInvoice.invoice_no)
              }
            >
              <Download className="h-3.5 w-3.5 mr-1.5" /> PDF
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
