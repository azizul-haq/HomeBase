import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  CreditCard,
  Plus,
  Search,
  Printer,
  Ban,
  Layers,
  CheckCircle,
  RefreshCw,
  Receipt,
  ArrowRight,
  ShieldCheck,
  User,
  Building2,
  Calendar,
} from 'lucide-react';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [voidFilter, setVoidFilter] = useState('');

  // Collect Payment Modal (Single Invoice)
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectSubmitting, setCollectSubmitting] = useState(false);
  const [collectForm, setCollectForm] = useState({
    invoice_id: '',
    amount: '',
    method: 'CASH',
    reference_no: '',
    paid_on: new Date().toISOString().split('T')[0],
    note: '',
  });

  // FIFO Collect Modal (Lump sum across tenant dues)
  const [fifoModalOpen, setFifoModalOpen] = useState(false);
  const [fifoSubmitting, setFifoSubmitting] = useState(false);
  const [tenants, setTenants] = useState([]);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [fifoForm, setFifoForm] = useState({
    tenant_id: '',
    amount: '',
    method: 'CASH',
    reference_no: '',
    paid_on: new Date().toISOString().split('T')[0],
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
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (methodFilter) params.method = methodFilter;
      if (voidFilter !== '') params.is_void = voidFilter;

      const res = await api.get('/payments', { params });
      setPayments(res.data?.data || res.data || []);
      setMeta(res.meta || res.data?.meta || null);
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
    const timer = setTimeout(() => {
      fetchPayments();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, methodFilter, voidFilter]);

  // Handle Single Payment Collect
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
        paid_on: new Date().toISOString().split('T')[0],
        note: '',
      });
      fetchPayments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to record payment';
      toast.error(msg);
    } finally {
      setCollectSubmitting(false);
    }
  };

  // Handle FIFO Collect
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
        `FIFO Collection: ৳ ${fifoData.total_collected || 0} settled across ${allocCount} invoice(s)`
      );
      setFifoModalOpen(false);
      setFifoForm({
        tenant_id: '',
        amount: '',
        method: 'CASH',
        reference_no: '',
        paid_on: new Date().toISOString().split('T')[0],
        note: '',
      });
      fetchPayments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to collect FIFO dues';
      toast.error(msg);
    } finally {
      setFifoSubmitting(false);
    }
  };

  // Handle Void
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

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Payments & Money Receipts</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Audit-compliant payment collections, FIFO multi-invoice allocation, and digital money receipts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setFifoModalOpen(true)}
            className="gap-2 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <Layers className="h-4 w-4" /> Collect Tenant Dues (FIFO)
          </Button>

          <Button onClick={() => setCollectModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        </div>
      </div>

      {/* Filter Strip */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search receipt #, invoice #, tenant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
            >
              <option value="">All Methods</option>
              <option value="CASH">Cash</option>
              <option value="BANK">Bank Transfer</option>
              <option value="BKASH">bKash</option>
              <option value="NAGAD">Nagad</option>
              <option value="CHEQUE">Cheque</option>
              <option value="ADVANCE_ADJUST">Advance Rent Adjust</option>
            </select>

            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={voidFilter}
              onChange={(e) => setVoidFilter(e.target.value)}
            >
              <option value="">All Records</option>
              <option value="false">Active Receipts</option>
              <option value="true">Voided Receipts</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt #</TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead>Tenant & Property</TableHead>
                <TableHead>Date Paid</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-2 block">Loading payment transactions...</span>
                  </TableCell>
                </TableRow>
              ) : payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-xs">
                    No payment transactions found.
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p) => {
                  return (
                    <TableRow key={p.id} className={p.is_void ? 'opacity-60 bg-muted/20 line-through' : ''}>
                      <TableCell className="font-mono font-bold text-xs text-primary">
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(p.id)}
                          className="hover:underline font-mono"
                        >
                          {p.receipt_no}
                        </button>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {p.invoice_no}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">{p.tenant_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          Unit {p.unit_no} • {p.building_name}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {formatDate(p.paid_on)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {p.method}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs">
                        {formatMoney(p.amount)}
                      </TableCell>
                      <TableCell className="text-center">
                        {p.is_void ? (
                          <Badge variant="destructive" className="text-[10px]">
                            VOID
                          </Badge>
                        ) : (
                          <Badge variant="success" className="text-[10px]">
                            VALID
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenReceipt(p.id)}
                            className="h-8 gap-1 text-xs"
                          >
                            <Printer className="h-3.5 w-3.5" /> Slip
                          </Button>

                          {!p.is_void && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setVoidingPayment(p);
                                setVoidReason('');
                                setVoidAlertOpen(true);
                              }}
                              className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                            >
                              <Ban className="h-3.5 w-3.5" />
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

      {/* Modal 1: Record Single Payment */}
      <Dialog open={collectModalOpen} onOpenChange={setCollectModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleCollectSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" /> Record Payment Receipt
              </DialogTitle>
              <DialogDescription className="text-xs">
                Record a collection payment against a specific invoice.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Select Unpaid Invoice</Label>
                <select
                  className="w-full flex h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                >
                  <option value="">-- Choose an unpaid/partial invoice --</option>
                  {pendingInvoices.map((inv) => {
                    const due = Number(inv.total) - Number(inv.paid_amount);
                    return (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoice_no} — Unit {inv.unit_no} ({inv.tenant_name || 'Tenant'}) — Due: ৳{due.toLocaleString()}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Target Invoice ID</Label>
                <Input
                  type="number"
                  placeholder="e.g. 1"
                  value={collectForm.invoice_id}
                  onChange={(e) => setCollectForm({ ...collectForm, invoice_id: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount (৳)</Label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="0.00"
                    value={collectForm.amount}
                    onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Payment Method</Label>
                  <select
                    className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Payment Date</Label>
                  <Input
                    type="date"
                    value={collectForm.paid_on}
                    onChange={(e) => setCollectForm({ ...collectForm, paid_on: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Reference # (Txn ID / Cheque)</Label>
                  <Input
                    placeholder="Optional"
                    value={collectForm.reference_no}
                    onChange={(e) => setCollectForm({ ...collectForm, reference_no: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input
                  placeholder="e.g. Rent installment"
                  value={collectForm.note}
                  onChange={(e) => setCollectForm({ ...collectForm, note: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCollectModalOpen(false)}
                disabled={collectSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={collectSubmitting}>
                {collectSubmitting ? 'Recording...' : 'Issue Money Receipt'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 2: FIFO Collect */}
      <Dialog open={fifoModalOpen} onOpenChange={setFifoModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={handleFifoSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" /> FIFO Multi-Invoice Dues Collection
              </DialogTitle>
              <DialogDescription className="text-xs">
                Enter a lump sum payment from a tenant to automatically settle their oldest unpaid invoices first.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Select Tenant</Label>
                <select
                  className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={fifoForm.tenant_id}
                  onChange={(e) => setFifoForm({ ...fifoForm, tenant_id: e.target.value })}
                  required
                >
                  <option value="">-- Select Tenant --</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name} ({t.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Lump Sum Amount (৳)</Label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="0.00"
                    value={fifoForm.amount}
                    onChange={(e) => setFifoForm({ ...fifoForm, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Payment Method</Label>
                  <select
                    className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Payment Date</Label>
                  <Input
                    type="date"
                    value={fifoForm.paid_on}
                    onChange={(e) => setFifoForm({ ...fifoForm, paid_on: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Reference #</Label>
                  <Input
                    placeholder="Optional"
                    value={fifoForm.reference_no}
                    onChange={(e) => setFifoForm({ ...fifoForm, reference_no: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input
                  placeholder="e.g. Lump sum quarterly settlement"
                  value={fifoForm.note}
                  onChange={(e) => setFifoForm({ ...fifoForm, note: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFifoModalOpen(false)}
                disabled={fifoSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={fifoSubmitting}>
                {fifoSubmitting ? 'Distributing...' : 'Execute FIFO Allocation'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 3: Void Payment Confirmation */}
      <AlertDialog open={voidAlertOpen} onOpenChange={setVoidAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="h-5 w-5" /> Void Payment Receipt #{voidingPayment?.receipt_no}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Voiding will reverse the ৳ {voidingPayment?.amount} payment on invoice{' '}
              <strong>{voidingPayment?.invoice_no}</strong> and restore its due balance. Voiding cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 py-2 text-xs">
            <Label>Mandatory Void Reason</Label>
            <Input
              placeholder="e.g. Bounced cheque, erroneous cash entry, double entry"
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
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {voidSubmitting ? 'Voiding...' : 'Confirm Void'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal 4: Digital Money Receipt Slip (Print-Optimized) */}
      <Dialog open={receiptModalOpen} onOpenChange={setReceiptModalOpen}>
        <DialogContent className="sm:max-w-[550px]">
          {activeReceipt && (
            <div>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="flex items-center gap-2 text-base">
                    <Receipt className="h-5 w-5 text-primary" /> Official Money Receipt
                  </DialogTitle>
                  <Badge variant={activeReceipt.is_void ? 'destructive' : 'success'}>
                    {activeReceipt.is_void ? 'VOID' : 'PAID'}
                  </Badge>
                </div>
                <DialogDescription className="text-xs">
                  Receipt #{activeReceipt.receipt_no} &bull; Issued {formatDate(activeReceipt.paid_on)}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4 space-y-4 text-xs">
                <div className="p-3 border rounded-lg bg-muted/20 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">Received From</span>
                    <p className="font-bold text-sm text-foreground">{activeReceipt.tenant_name}</p>
                    <p className="text-muted-foreground">Unit {activeReceipt.unit_no} &bull; {activeReceipt.building_name}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">Amount Paid</span>
                    <p className="text-xl font-bold font-mono text-primary">{formatMoney(activeReceipt.amount)}</p>
                    <p className="text-muted-foreground font-mono">via {activeReceipt.method}</p>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-b py-3 text-xs">
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Linked Invoice</span>
                    <span className="font-mono font-medium">{activeReceipt.invoice_no}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Invoice Total</span>
                    <span className="font-mono">{formatMoney(activeReceipt.invoice_total)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Remaining Invoice Due</span>
                    <span className="font-mono font-bold text-foreground">
                      {formatMoney(activeReceipt.invoice_due_amount)}
                    </span>
                  </div>
                  {activeReceipt.reference_no && (
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Transaction Reference</span>
                      <span className="font-mono">{activeReceipt.reference_no}</span>
                    </div>
                  )}
                  {activeReceipt.note && (
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Note</span>
                      <span>{activeReceipt.note}</span>
                    </div>
                  )}
                </div>

                {activeReceipt.is_void && (
                  <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                    <strong>Payment Voided:</strong> {activeReceipt.void_reason} (by {activeReceipt.voided_by_name || 'Admin'})
                  </div>
                )}
              </div>

              <DialogFooter className="flex items-center justify-between sm:justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Received by: {activeReceipt.received_by_name || 'System Auto-Adjust'}
                </span>
                <Button size="sm" onClick={() => window.print()} className="gap-1.5">
                  <Printer className="h-4 w-4" /> Print Receipt Slip
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
