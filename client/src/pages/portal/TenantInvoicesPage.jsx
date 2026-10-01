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
import { formatDate, formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Receipt,
  CreditCard,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Wallet,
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
    try {
      toast.info('Generating PDF statement...');
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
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
    }
  };

  const handleOpenPayModal = (inv) => {
    setSelectedInvoice(inv);
    setPayAmount(String(Number(inv.total) - Number(inv.paid_amount)));
    setGateway('BKASH');
    setSimStep(1);
    setMobileNumber('01712345678');
    setPinCode('1234');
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
                            <Badge
                              variant={
                                inv.status === 'PAID'
                                  ? 'success'
                                  : inv.status === 'PARTIAL'
                                  ? 'secondary'
                                  : 'destructive'
                              }
                              className="text-[10px]"
                            >
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1"
                                onClick={() => handleDownloadPdf(inv.id, inv.invoice_no)}
                                title="Download PDF statement"
                              >
                                <Download className="h-3.5 w-3.5" /> PDF
                              </Button>

                              {due > 0 && inv.status !== 'CANCELLED' && (
                                <Button
                                  size="sm"
                                  className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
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
        </TabsContent>

        {/* TAB 2: PAYMENTS */}
        <TabsContent value="payments">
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
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                        Loading receipts...
                      </TableCell>
                    </TableRow>
                  ) : payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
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
                            {p.method}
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
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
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
                        ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold ring-2 ring-blue-500/20'
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    <CreditCard className="h-5 w-5 mx-auto mb-1 text-blue-600" />
                    Debit Card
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
                  <Label>{gateway === 'BANK' ? 'Card Number' : `${gateway} Wallet Number`}</Label>
                  <Input
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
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
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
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
                  <span>ONLINE_MOCK ({gateway})</span>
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
    </div>
  );
}
