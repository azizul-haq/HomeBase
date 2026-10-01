import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  Plus,
  Search,
  Filter,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Building2,
  Calendar,
} from 'lucide-react';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [buildings, setBuildings] = useState([]);

  // Generate Invoices Modal State
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genForm, setGenForm] = useState({
    billing_month: (() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    })(),
    building_id: '',
    auto_adjust_advance: true,
  });

  const fetchBuildings = async () => {
    try {
      const res = await api.get('/buildings');
      setBuildings(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    }
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (statusFilter) params.status = statusFilter;
      if (buildingFilter) params.building_id = buildingFilter;

      const res = await api.get('/invoices', { params });
      setInvoices(res.data?.data || res.data || []);
      setMeta(res.meta || res.data?.meta || null);
    } catch (err) {
      console.error('Failed to load invoices:', err);
      toast.error('Failed to load invoices list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInvoices();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, statusFilter, buildingFilter]);

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    try {
      setGenerating(true);
      const payload = {
        billing_month: genForm.billing_month,
        auto_adjust_advance: genForm.auto_adjust_advance,
      };
      if (genForm.building_id) payload.building_id = Number(genForm.building_id);

      const res = await api.post('/invoices/generate', payload);
      const resPayload = res.data?.data || res.data || {};
      const generated_count = resPayload.generated_count || 0;
      const skipped_count = resPayload.skipped_count || 0;
      toast.success(
        `Invoice Generation: ${generated_count} generated, ${skipped_count} skipped (already billed)`
      );
      setGenerateModalOpen(false);
      fetchInvoices();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to generate monthly invoices';
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  // Compute summary stats from loaded invoices
  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + Number(inv.paid_amount), 0);
  const totalDue = invoices.reduce((sum, inv) => sum + Number(inv.due_amount), 0);
  const overdueCount = invoices.filter((inv) => inv.is_overdue).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Monthly Invoices & Billing</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated and manual itemized monthly rent, service charge, and utility billing engine.
          </p>
        </div>

        <Button onClick={() => setGenerateModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Generate Monthly Invoices
        </Button>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-muted-foreground">Total Invoiced</span>
            <div className="text-xl font-bold text-foreground">{formatMoney(totalBilled)}</div>
            <p className="text-[11px] text-muted-foreground">{invoices.length} invoices in view</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-muted-foreground">Total Collected</span>
            <div className="text-xl font-bold text-green-600 dark:text-green-400">
              {formatMoney(totalCollected)}
            </div>
            <p className="text-[11px] text-muted-foreground">Paid via cash, bank & advance</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-muted-foreground">Outstanding Dues</span>
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
              {formatMoney(totalDue)}
            </div>
            <p className="text-[11px] text-muted-foreground">Pending tenant payments</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-muted-foreground">Overdue Invoices</span>
            <div className="text-xl font-bold text-rose-600 dark:text-rose-400">
              {overdueCount}
            </div>
            <p className="text-[11px] text-muted-foreground">Past invoice due date</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Strip */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search invoice #, tenant, unit..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partial</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Property & Unit</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Billing Month</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Due</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-2 block">Loading invoices...</span>
                  </TableCell>
                </TableRow>
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground text-xs">
                    No invoices found. Click &quot;Generate Monthly Invoices&quot; to run the billing engine.
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((inv) => {
                  const isPaid = inv.status === 'PAID';
                  const isPartial = inv.status === 'PARTIAL';
                  const isUnpaid = inv.status === 'UNPAID';
                  const isCancelled = inv.status === 'CANCELLED';

                  return (
                    <TableRow key={inv.id} className="hover:bg-muted/40">
                      <TableCell className="font-mono font-bold text-xs">
                        <Link
                          to={`/billing/invoices/${inv.id}`}
                          className="hover:underline text-primary"
                        >
                          {inv.invoice_no}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-semibold text-foreground">Unit {inv.unit_no}</div>
                        <div className="text-[11px] text-muted-foreground">{inv.building_name}</div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">{inv.tenant_name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {inv.tenant_phone}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {inv.billing_month.slice(0, 7)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs">
                        {formatMoney(inv.total)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-green-600 dark:text-green-400">
                        {formatMoney(inv.paid_amount)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs">
                        {Number(inv.due_amount) > 0 ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            {formatMoney(inv.due_amount)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">৳ 0.00</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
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
                            className="text-[10px]"
                          >
                            {inv.status}
                          </Badge>
                          {inv.is_overdue && (
                            <span className="text-[9px] text-rose-500 font-semibold">
                              {inv.overdue_days}d overdue
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-xs">
                          <Link to={`/billing/invoices/${inv.id}`}>
                            View <ArrowRight className="h-3 w-3" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal: Generate Monthly Invoices */}
      <Dialog open={generateModalOpen} onOpenChange={setGenerateModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleGenerateSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" /> Generate Monthly Invoices
              </DialogTitle>
              <DialogDescription className="text-xs">
                Compute itemized rent, utilities, meter readings, and auto-adjust advance balances.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Billing Month</Label>
                <Input
                  type="month"
                  value={genForm.billing_month}
                  onChange={(e) => setGenForm({ ...genForm, billing_month: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Target Building (Optional)</Label>
                <select
                  className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={genForm.building_id}
                  onChange={(e) => setGenForm({ ...genForm, building_id: e.target.value })}
                >
                  <option value="">All Buildings in Workspace</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold">Auto-Adjust Advance Rent</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically apply available tenant advance rent balance to cover this invoice.
                  </p>
                </div>
                <Switch
                  checked={genForm.auto_adjust_advance}
                  onCheckedChange={(checked) =>
                    setGenForm({ ...genForm, auto_adjust_advance: checked })
                  }
                />
              </div>

              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-foreground space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-xs text-primary">
                  <CheckCircle className="h-4 w-4" /> Idempotent Execution Guarantee
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Running invoice generation will skip any agreement that has already been billed for this month. No duplicate invoices will ever be created.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateModalOpen(false)}
                disabled={generating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={generating}>
                {generating ? 'Generating Invoices...' : 'Run Billing Engine'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
