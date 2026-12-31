import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatMoney, formatPaymentMethod, formatEntityId, formatHumanLabel } from '@/lib/utils';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { toast } from 'sonner';
import {
  Receipt,
  ArrowLeft,
  Printer,
  Download,
  Calendar,
  Building2,
  Home,
  User,
  CreditCard,
  Ban,
  CheckCircle,
  AlertTriangle,
  FileText,
  Clock,
  ExternalLink,
} from 'lucide-react';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Cancel Modal State
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    try {
      setDownloadingPdf(true);
      const blob = await api.get(`/invoices/${invoice.id}/pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoice.invoice_no}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to download invoice PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/invoices/${id}`);
      setInvoice(res.data?.data || res.data || null);
    } catch (err) {
      console.error('Failed to load invoice details:', err);
      toast.error('Failed to load invoice details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      toast.error('Cancellation reason is required');
      return;
    }

    try {
      setCancelling(true);
      await api.post(`/invoices/${id}/cancel`, {
        cancelled_reason: cancelReason.trim(),
      });
      toast.success('Invoice cancelled successfully');
      setCancelModalOpen(false);
      fetchInvoice();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cancel invoice';
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-bold">Invoice not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/billing/invoices">
            <ArrowLeft className="h-4 w-4" /> Back to Invoices
          </Link>
        </Button>
      </div>
    );
  }

  const isPaid = invoice.status === 'PAID';
  const isPartial = invoice.status === 'PARTIAL';
  const isUnpaid = invoice.status === 'UNPAID';
  const isCancelled = invoice.status === 'CANCELLED';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/billing/invoices">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <HomeBaseIcon className="h-7 w-7 shrink-0" />
              <h2 className="text-2xl font-bold tracking-tight">Invoice {invoice.invoice_no}</h2>
              <Badge
                variant={
                  isPaid
                    ? 'success'
                    : isPartial
                    ? 'warning'
                    : isCancelled
                    ? 'secondary'
                    : 'destructive'
                }
              >
                {formatHumanLabel(invoice.status)}
              </Badge>
              {invoice.is_overdue && (
                <Badge variant="destructive" className="text-xs">
                  {invoice.overdue_days} Days Overdue
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Billing Period: {invoice.billing_month.slice(0, 7)} &bull; Issued {formatDate(invoice.issue_date)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="gap-1.5"
          >
            <Download className="h-4 w-4" /> {downloadingPdf ? 'Downloading...' : 'Download PDF'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" /> Print Invoice
          </Button>

          {!isCancelled && Number(invoice.paid_amount) === 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCancelModalOpen(true)}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
            >
              <Ban className="h-4 w-4" /> Cancel Invoice
            </Button>
          )}
        </div>
      </div>

      {/* Cancelled Banner */}
      {isCancelled && (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="p-4 flex items-center gap-3 text-xs">
            <Ban className="h-5 w-5 text-destructive" />
            <div>
              <strong className="text-destructive font-semibold">Invoice Cancelled</strong>
              <p className="text-muted-foreground mt-0.5">
                Reason: {invoice.cancelled_reason || 'Administrative cancellation'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grid: Tenant & Property Overview */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: Property & Lease */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" /> Apartment Property
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="p-2.5 bg-muted/40 rounded-lg">
              <div className="font-bold text-sm text-foreground">
                {invoice.unit_id ? `${formatEntityId('unit', invoice.unit_id)} · ` : ''}Unit {invoice.unit_no}
              </div>
              <p className="text-muted-foreground">{invoice.building_name}</p>
              <p className="text-muted-foreground">{invoice.building_address}</p>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Lease Agreement</span>
              <Button asChild variant="link" className="p-0 h-auto text-xs text-primary font-mono">
                <Link to={`/agreements/${invoice.agreement_id}`}>
                  {formatEntityId('agreement', invoice.agreement_id)} &rarr;
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Primary Tenant */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Primary Tenant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="p-2.5 bg-muted/40 rounded-lg">
              <div className="font-bold text-sm text-foreground">
                {invoice.tenant_id ? `${formatEntityId('tenant', invoice.tenant_id)} · ` : ''}{invoice.tenant_name}
              </div>
              <p className="text-muted-foreground font-mono">{invoice.tenant_phone}</p>
              {invoice.tenant_email && (
                <p className="text-muted-foreground">{invoice.tenant_email}</p>
              )}
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Tenant Dossier</span>
              <Button asChild variant="link" className="p-0 h-auto text-xs text-primary">
                <Link to={`/tenants/${invoice.tenant_id}`}>View Profile &rarr;</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Payment & Dates */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Billing Terms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Issue Date</span>
              <span className="font-medium text-foreground">{formatDate(invoice.issue_date)}</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Due Date</span>
              <span className="font-bold text-foreground">{formatDate(invoice.due_date)}</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Grace Days</span>
              <span>{invoice.grace_days || 0} Days</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Late Fee Rule</span>
              <span>{invoice.late_fee_type === 'NONE' ? 'None' : formatHumanLabel(invoice.late_fee_type)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Itemized Line Items Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" /> Itemized Billing Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead className="w-32">Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right w-24">Qty</TableHead>
                <TableHead className="text-right w-32">Unit Price</TableHead>
                <TableHead className="text-right w-36">Total Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items?.map((item, idx) => (
                <TableRow key={item.id}>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {item.item_type === 'BILL' ? 'Utility Bill' : formatHumanLabel(item.item_type)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium text-xs text-foreground">
                    {item.description}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {Number(item.quantity).toFixed(0)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {formatMoney(item.unit_price)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                    {formatMoney(item.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>

        {/* Financial Summary Box */}
        <CardFooter className="flex flex-col sm:flex-row items-end sm:justify-end gap-2 p-4 bg-muted/20 border-t">
          <div className="w-full sm:w-72 space-y-1.5 text-xs">
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono">{formatMoney(invoice.subtotal)}</span>
            </div>
            {Number(invoice.late_fee) > 0 && (
              <div className="flex justify-between py-1 text-rose-500">
                <span>Late Fee</span>
                <span className="font-mono">+{formatMoney(invoice.late_fee)}</span>
              </div>
            )}
            {Number(invoice.discount) > 0 && (
              <div className="flex justify-between py-1 text-green-600">
                <span>Discount</span>
                <span className="font-mono">-{formatMoney(invoice.discount)}</span>
              </div>
            )}
            <div className="flex justify-between py-1.5 border-t border-b font-bold text-sm text-foreground">
              <span>Total Invoiced</span>
              <span className="font-mono">{formatMoney(invoice.total)}</span>
            </div>
            <div className="flex justify-between py-1 text-green-600 dark:text-green-400 font-semibold">
              <span>Amount Paid</span>
              <span className="font-mono">{formatMoney(invoice.paid_amount)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-t font-extrabold text-base text-primary">
              <span>Balance Due</span>
              <span className="font-mono">{formatMoney(invoice.due_amount)}</span>
            </div>
          </div>
        </CardFooter>
      </Card>

      {/* Payment Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" /> Payment Transactions & Receipts
          </CardTitle>
          <CardDescription className="text-xs">
            Receipts issued for this invoice.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt #</TableHead>
                <TableHead>Date Paid</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead className="text-right">Amount Paid</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Received By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!invoice.payments || invoice.payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                    No payment receipts recorded for this invoice yet.
                  </TableCell>
                </TableRow>
              ) : (
                invoice.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono font-bold text-xs text-primary">
                      {p.receipt_no}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatDate(p.paid_on)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {formatPaymentMethod(p.method)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-xs text-green-600 dark:text-green-400">
                      {formatMoney(p.amount)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.note || '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.received_by_name || 'System Auto-Adjust'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal: Cancel Invoice */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <form onSubmit={handleCancelSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <Ban className="h-5 w-5" /> Cancel Invoice
              </DialogTitle>
              <DialogDescription className="text-xs">
                Provide a reason for voiding/cancelling invoice {invoice.invoice_no}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Cancellation Reason</Label>
                <Input
                  placeholder="e.g. Agreement terms amended or billing recalculated"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelModalOpen(false)}
                disabled={cancelling}
              >
                Back
              </Button>
              <Button type="submit" variant="destructive" disabled={cancelling}>
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
