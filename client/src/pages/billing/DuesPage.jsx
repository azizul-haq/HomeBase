import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  History,
  AlertTriangle,
  Clock,
  ArrowRight,
  RefreshCw,
  Zap,
  Building2,
  DollarSign,
  ShieldAlert,
} from 'lucide-react';

export default function DuesPage() {
  const [duesData, setDuesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState('');

  // Late Fee Job State
  const [runningJob, setRunningJob] = useState(false);

  // Waive Late Fee Modal
  const [waiveModalOpen, setWaiveModalOpen] = useState(false);
  const [waivingInvoice, setWaivingInvoice] = useState(null);
  const [waiveReason, setWaiveReason] = useState('');
  const [waiving, setWaiving] = useState(false);

  const fetchBuildings = async () => {
    try {
      const res = await api.get('/buildings');
      setBuildings(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    }
  };

  const fetchDues = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedBuilding) params.building_id = selectedBuilding;

      const res = await api.get('/invoices/dues', { params });
      setDuesData(res.data?.data || res.data || null);
    } catch (err) {
      console.error('Failed to load dues report:', err);
      toast.error('Failed to load aging dues report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    fetchDues();
  }, [selectedBuilding]);

  const handleRunLateFeeJob = async () => {
    try {
      setRunningJob(true);
      const res = await api.post('/invoices/late-fees/run');
      toast.success(res.data.message || 'Late fee assessment job executed');
      fetchDues();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to run late fee job';
      toast.error(msg);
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
        reason: waiveReason.trim() || 'Friendly customer accommodation',
      });
      toast.success(`Waived late fee on invoice ${waivingInvoice.invoice_no}`);
      setWaiveModalOpen(false);
      setWaivingInvoice(null);
      setWaiveReason('');
      fetchDues();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to waive late fee';
      toast.error(msg);
    } finally {
      setWaiving(false);
    }
  };

  if (loading && !duesData) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const summary = duesData?.summary || {
    total_outstanding: 0,
    current: 0,
    bucket_1_30: 0,
    bucket_31_60: 0,
    bucket_61_90: 0,
    bucket_90_plus: 0,
  };

  const invoices = duesData?.invoices || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dues Tracking & Aging Buckets</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor outstanding tenant receivables across 0 to 90+ days aging brackets and manage automated late fee assessments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleRunLateFeeJob}
            disabled={runningJob}
            className="gap-2 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
          >
            {runningJob ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Assess Late Fees Now
          </Button>
        </div>
      </div>

      {/* 5-Column Aging Buckets KPI Strip */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="border-border bg-card">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-muted-foreground font-medium">Current (Not Due)</span>
            <div className="text-lg font-bold font-mono text-foreground">
              {formatMoney(summary.current)}
            </div>
            <p className="text-[10px] text-muted-foreground">Within due date</p>
          </CardContent>
        </Card>

        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">1–30 Days Overdue</span>
            <div className="text-lg font-bold font-mono text-amber-600">
              {formatMoney(summary.bucket_1_30)}
            </div>
            <p className="text-[10px] text-muted-foreground">Grace expired</p>
          </CardContent>
        </Card>

        <Card className="border-orange-500/20 bg-orange-500/5">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-orange-700 dark:text-orange-300 font-medium">31–60 Days Overdue</span>
            <div className="text-lg font-bold font-mono text-orange-600">
              {formatMoney(summary.bucket_31_60)}
            </div>
            <p className="text-[10px] text-muted-foreground">Notice level 1</p>
          </CardContent>
        </Card>

        <Card className="border-rose-500/20 bg-rose-500/5">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-rose-700 dark:text-rose-300 font-medium">61–90 Days Overdue</span>
            <div className="text-lg font-bold font-mono text-rose-600">
              {formatMoney(summary.bucket_61_90)}
            </div>
            <p className="text-[10px] text-muted-foreground">Notice level 2</p>
          </CardContent>
        </Card>

        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-destructive font-semibold">90+ Days Delinquent</span>
            <div className="text-lg font-bold font-mono text-destructive">
              {formatMoney(summary.bucket_90_plus)}
            </div>
            <p className="text-[10px] text-muted-foreground">Legal escalation</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Strip */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Label className="text-xs text-muted-foreground">Filter Building:</Label>
            <select
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedBuilding}
              onChange={(e) => setSelectedBuilding(e.target.value)}
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-muted-foreground">
            Total Outstanding: <strong className="font-mono text-foreground text-sm">{formatMoney(summary.total_outstanding)}</strong>
          </div>
        </CardContent>
      </Card>

      {/* Aging Dues Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Property & Unit</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Aging Bracket</TableHead>
                <TableHead className="text-right">Late Fee</TableHead>
                <TableHead className="text-right">Outstanding Due</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-xs">
                    Great news! No outstanding dues found across your active leases.
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((inv) => {
                  const days = Number(inv.overdue_days);
                  const isCurrent = days === 0;
                  const isSevere = days > 60;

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
                        {formatDate(inv.due_date)}
                      </TableCell>
                      <TableCell>
                        {isCurrent ? (
                          <Badge variant="outline" className="text-[10px]">
                            Current
                          </Badge>
                        ) : (
                          <Badge
                            variant={isSevere ? 'destructive' : 'warning'}
                            className="text-[10px] gap-1"
                          >
                            <Clock className="h-3 w-3" />
                            {days} Days Overdue
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {Number(inv.late_fee) > 0 ? (
                          <span className="text-rose-500 font-semibold">
                            +{formatMoney(inv.late_fee)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">৳ 0.00</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs text-rose-600 dark:text-rose-400">
                        {formatMoney(inv.due_amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {Number(inv.late_fee) > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setWaivingInvoice(inv);
                                setWaiveReason('');
                                setWaiveModalOpen(true);
                              }}
                              className="text-xs h-8 text-muted-foreground hover:text-foreground"
                            >
                              Waive Fee
                            </Button>
                          )}

                          <Button asChild size="sm" variant="outline" className="text-xs h-8">
                            <Link to={`/billing/invoices/${inv.id}`}>
                              View <ArrowRight className="h-3 w-3 ml-1" />
                            </Link>
                          </Button>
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

      {/* Modal: Waive Late Fee */}
      <Dialog open={waiveModalOpen} onOpenChange={setWaiveModalOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <form onSubmit={handleWaiveSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" /> Waive Late Payment Fee
              </DialogTitle>
              <DialogDescription className="text-xs">
                Waiving late fee of {formatMoney(waivingInvoice?.late_fee || 0)} on invoice{' '}
                <strong>{waivingInvoice?.invoice_no}</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Waiver Reason</Label>
                <Input
                  placeholder="e.g. Bank technical delay, first-time courtesy"
                  value={waiveReason}
                  onChange={(e) => setWaiveReason(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setWaiveModalOpen(false)}
                disabled={waiving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={waiving}>
                {waiving ? 'Waiving...' : 'Confirm Fee Waiver'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
