import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatMoney, formatPaymentMethod, formatHumanLabel } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { toast } from 'sonner';
import {
  Receipt,
  CreditCard,
  Download,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  Wallet,
  Eye,
} from 'lucide-react';

export default function TenantInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Mock Payment Gateway Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [gateway, setGateway] = useState('BKASH');
  const [payAmount, setPayAmount] = useState('');
  const [simStep, setSimStep] = useState(1); // 1: Amount & Gateway, 2: Mobile / PIN verification, 3: Success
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
      setInvoices(invRes.data?.data || invRes.data || []);
      setPayments(payRes.data?.data || payRes.data || []);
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
      if (url) {
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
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
      if (url) {
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
    }
  };

  const handleOpenPayModal = (inv) => {
    setSelectedInvoice(inv);
    setPayAmount(String(Number(inv.total) - Number(inv.paid_amount)));
    setGateway('BKASH');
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Invoices & Payment Receipts</h2>
        <p className="text-muted-foreground text-sm">
          Download monthly rental statements, view transaction receipts, or pay outstanding dues online.
        </p>
      </div>

      <Tabs defaultValue="invoices" className="space-y-4">
        <TabsList>
          <TabsTrigger value="invoices" className="gap-1.5 text-xs">
            <Receipt className="h-3.5 w-3.5" /> My Invoices ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5 text-xs">
            <CreditCard className="h-3.5 w-3.5" /> Payment Receipts ({payments.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: INVOICES */}
        <TabsContent value="invoices">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Billing Month</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Balance Due</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-xs text-muted-foreground">
                          Loading invoices...
                        </TableCell>
                      </TableRow>
                    ) : invoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                          No invoices generated for your account yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      invoices.map((inv) => {
                        const due = Number(inv.total) - Number(inv.paid_amount);
                        return (
                          <TableRow key={inv.id}>
                            <TableCell className="font-mono text-xs font-semibold text-primary">
                              {inv.invoice_no}
                            </TableCell>
                            <TableCell className="text-xs">
                              {formatDate(inv.billing_month)}
                            </TableCell>
                            <TableCell className="text-xs">
                              {formatDate(inv.due_date)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs">
                              {formatMoney(inv.total)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs text-emerald-600">
                              {formatMoney(inv.paid_amount)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs font-bold text-foreground">
                              {formatMoney(due)}
                            </TableCell>
                            <TableCell className="text-center">
                              <StatusBadge status={inv.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs gap-1 border-[#E5EAEB] text-[#334155]"
                                  onClick={() => setBreakdownInvoice(inv)}
                                  title="View itemized breakdown"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Details
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs gap-1 border-[#E5EAEB] text-[#0F766E]"
                                  onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                                  title="Download PDF statement"
                                >
                                  <Download className="h-3.5 w-3.5" /> PDF
                                </Button>

                                {due > 0 && inv.status !== 'CANCELLED' && (
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs gap-1 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                                    onClick={() => handleOpenPayModal(inv)}
                                  >
                                    <CreditCard className="h-3.5 w-3.5" /> Pay
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Invoice Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-6 text-center text-xs text-[#64748B]">
                Loading invoices...
              </div>
            ) : invoices.length === 0 ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-8 text-center text-xs text-[#64748B]">
                No invoices generated for your account yet.
              </div>
            ) : (
              invoices.map((inv) => {
                const due = Number(inv.total) - Number(inv.paid_amount);
                return (
                  <div
                    key={inv.id}
                    className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-[13px] font-bold text-[#0F766E]">
                          {inv.invoice_no}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {formatDate(inv.billing_month)} · Due {formatDate(inv.due_date)}
                        </div>
                      </div>
                      <StatusBadge status={inv.status} />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5EAEB] text-center">
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Total</div>
                        <div className="text-[12px] font-semibold text-[#0F172A] tabular-nums">
                          {formatMoney(inv.total)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Paid</div>
                        <div className="text-[12px] font-semibold text-[#059669] tabular-nums">
                          {formatMoney(inv.paid_amount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[#64748B]">Balance</div>
                        <div className="text-[12px] font-bold text-[#0F172A] tabular-nums">
                          {formatMoney(due)}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-9 text-xs gap-1.5 border-[#E5EAEB] text-[#0F766E]"
                        onClick={() => setBreakdownInvoice(inv)}
                      >
                        <Eye className="h-3.5 w-3.5" /> View Breakdown
                      </Button>
                      {due > 0 && inv.status !== 'CANCELLED' && (
                        <Button
                          size="sm"
                          className="w-full h-10 text-xs font-semibold gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                          onClick={() => handleOpenPayModal(inv)}
                        >
                          <CreditCard className="h-4 w-4" /> Pay Now (bKash / Nagad)
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-9 text-xs gap-1.5 border-[#E5EAEB] text-[#334155]"
                        onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                      >
                        <Download className="h-3.5 w-3.5" /> Download PDF
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* TAB 2: PAYMENTS */}
        <TabsContent value="payments">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Receipt #</TableHead>
                      <TableHead>Paid Date</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Invoice Ref</TableHead>
                      <TableHead>Transaction Ref</TableHead>
                      <TableHead className="text-right">Amount Paid</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                          Loading receipts...
                        </TableCell>
                      </TableRow>
                    ) : payments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          No completed payment transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs font-semibold text-foreground">
                            {p.receipt_no}
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatDate(p.paid_on)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                              {formatPaymentMethod(p.method)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-mono text-muted-foreground">
                            {p.invoice_no}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-muted-foreground">
                            {p.reference_no || '—'}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-sm text-emerald-600">
                            {formatMoney(p.amount)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                              title="Download Receipt PDF"
                            >
                              <Download className="h-3.5 w-3.5" /> Receipt PDF
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Payment Receipt Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-6 text-center text-xs text-[#64748B]">
                Loading receipts...
              </div>
            ) : payments.length === 0 ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-8 text-center text-xs text-[#64748B]">
                No completed payment transactions found.
              </div>
            ) : (
              payments.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[12.5px] font-bold text-[#0F172A]">
                        {p.receipt_no}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {formatDate(p.paid_on)} · Invoice {p.invoice_no}
                      </div>
                    </div>
                    <div className="text-right font-mono font-bold text-[14px] text-[#059669]">
                      {formatMoney(p.amount)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#E5EAEB]">
                    <Badge variant="outline" className="text-[10px]">
                      {formatPaymentMethod(p.method)}
                    </Badge>
                    <span className="font-mono text-[#64748B]">{p.reference_no || '—'}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-9 text-xs gap-1.5 border-[#E5EAEB] text-[#0F766E]"
                    onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                  >
                    <Download className="h-3.5 w-3.5" /> Download Receipt PDF
                  </Button>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* MOCK ONLINE PAYMENT GATEWAY DIALOG (AP-20) */}
      <Dialog open={payModalOpen} onOpenChange={setPayModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" /> Online Payment Gateway
            </DialogTitle>
            <DialogDescription>
              Pay invoice #{selectedInvoice?.invoice_no} securely via mobile banking or card.
            </DialogDescription>
          </DialogHeader>

          {simStep === 1 && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice Total:</span>
                  <span className="font-mono">{formatMoney(selectedInvoice?.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Current Due Balance:</span>
                  <span className="font-mono font-bold text-destructive">
                    {formatMoney(Number(selectedInvoice?.total) - Number(selectedInvoice?.paid_amount))}
                  </span>
                </div>
              </div>

              {/* Gateway selector */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Select Payment Method</Label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setGateway('BKASH')}
                    className={`p-3 rounded-lg border text-center transition-all ${
                      gateway === 'BKASH'
                        ? 'border-pink-500 bg-pink-500/10 text-pink-700 dark:text-pink-300 font-bold ring-2 ring-pink-500/20'
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 mx-auto mb-1 text-pink-600" />
                    bKash
                  </button>

                  <button
                    type="button"
                    onClick={() => setGateway('NAGAD')}
                    className={`p-3 rounded-lg border text-center transition-all ${
                      gateway === 'NAGAD'
                        ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300 font-bold ring-2 ring-orange-500/20'
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 mx-auto mb-1 text-orange-600" />
                    Nagad
                  </button>

                  <button
                    type="button"
                    onClick={() => setGateway('BANK')}
                    className={`p-3 rounded-lg border text-center transition-all ${
                      gateway === 'BANK'
                        ? 'border-[#147A6E] bg-[#E6F4F2] text-[#0F766E] font-bold ring-2 ring-[#147A6E]/20'
                        : 'border-[#E5EAEB] hover:bg-[#F8FAFB]'
                    }`}
                  >
                    <CreditCard className="h-5 w-5 mx-auto mb-1 text-[#147A6E]" />
                    Bank / Card
                  </button>
                </div>
              </div>

              {/* Amount input */}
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
                <p className="text-[11px] text-muted-foreground">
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
                  className="gap-1.5"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {simStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-muted/40 rounded-lg text-center space-y-1">
                <Badge variant="outline" className="text-[10px] uppercase font-bold">
                  {gateway} Mock Gateway
                </Badge>
                <p className="text-2xl font-bold font-mono text-foreground mt-1">
                  {formatMoney(payAmount)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Simulated sandbox transaction. No real money will be debited.
                </p>
              </div>

              <div className="space-y-2">
                <div className="space-y-1">
                  <Label>{gateway === 'BANK' ? 'Account / Card Number' : `${formatPaymentMethod(gateway)} Wallet Number`}</Label>
                  <Input
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder={gateway === 'BANK' ? 'Enter account or card number' : '017XXXXXXXX'}
                    className="font-mono text-xs border-[#D4DCDF] focus:border-[#147A6E]"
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
                    className="font-mono text-xs tracking-widest border-[#D4DCDF] focus:border-[#147A6E]"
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
              <div className="h-12 w-12 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-foreground">Payment Successful!</h3>
                <p className="text-xs text-muted-foreground">
                  Receipt #{paymentReceipt?.receipt_no} has been recorded in your ledger.
                </p>
              </div>

              <div className="p-3 bg-muted/40 rounded-lg text-left space-y-1 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount Paid:</span>
                  <span className="font-bold text-emerald-600">{formatMoney(payAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Method:</span>
                  <span>Online Payment ({formatPaymentMethod(gateway)})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remaining Invoice Due:</span>
                  <span>{formatMoney(paymentReceipt?.remaining_due)}</span>
                </div>
              </div>

              <DialogFooter>
                <Button onClick={() => setPayModalOpen(false)} className="w-full">
                  Done
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* INLINE INVOICE BREAKDOWN MODAL */}
      <Dialog
        open={Boolean(breakdownInvoice)}
        onOpenChange={(open) => !open && setBreakdownInvoice(null)}
      >
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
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
              <div className="border border-[#E5EAEB] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB] text-[10px] font-bold uppercase text-[#64748B]">
                      <th className="px-3 py-2">Charge</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAEB]">
                    {breakdownInvoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2">
                          <span className="font-medium text-[#0F172A] block">{item.description}</span>
                          <span className="text-[10px] text-[#64748B]">{formatHumanLabel(item.item_type)}</span>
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

            <div className="rounded-lg bg-[#F8FAFB] border border-[#E5EAEB] p-3.5 space-y-1.5">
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
              <div className="flex justify-between pt-1.5 border-t border-[#E5EAEB] text-[13px] font-bold text-[#0F172A]">
                <span>Balance Due</span>
                <span className="tabular-nums text-[#0F766E]">
                  {formatMoney(
                    Math.max(
                      0,
                      Number(breakdownInvoice?.total || 0) - Number(breakdownInvoice?.paid_amount || 0)
                    )
                  )}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-[#E5EAEB] gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-[#E5EAEB]"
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
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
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
