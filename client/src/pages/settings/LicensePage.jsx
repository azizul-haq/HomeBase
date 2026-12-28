import React, { useState, useEffect, useCallback } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import {
  BadgeCheck,
  Calendar,
  Building2,
  Sparkles,
  CreditCard,
  Loader2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const formatBDT = (amount) =>
  `৳${Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;

const statusBadgeClass = (status) => {
  switch (status) {
    case 'ACTIVE':
    case 'APPROVED':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'GRACE':
    case 'PENDING':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30';
    case 'READ_ONLY':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30';
    case 'SUSPENDED':
    case 'REJECTED':
      return 'bg-destructive/15 text-destructive border-destructive/30';
    default:
      return '';
  }
};

export default function LicensePage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Branding form
  const [workspaceName, setWorkspaceName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [savingBranding, setSavingBranding] = useState(false);

  // Renewal modal
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewSubmitting, setRenewSubmitting] = useState(false);
  const [renewForm, setRenewForm] = useState({
    billing_cycle: 'YEARLY',
    payment_method: 'BKASH',
    trx_id: '',
    sender_phone: '',
  });

  const fetchLicense = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/license/me');
      setData(res.data);
      if (res.data?.license) {
        setWorkspaceName(res.data.license.workspace_name || '');
        setLogoUrl(res.data.license.logo_url || '');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load license details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLicense();
  }, [fetchLicense]);

  const handleBrandingSubmit = async (e) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      await api.patch('/license/branding', {
        workspace_name: workspaceName,
        logo_url: logoUrl,
      });
      toast.success('Workspace branding updated');
      fetchLicense();
    } catch (err) {
      toast.error(err.message || 'Failed to update branding');
    } finally {
      setSavingBranding(false);
    }
  };

  const selectedAmount = renewForm.billing_cycle === 'MONTHLY' ? 1000 : 10000;

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    setRenewSubmitting(true);
    try {
      await api.post('/license/renew', {
        billing_cycle: renewForm.billing_cycle,
        amount: selectedAmount,
        payment_method: renewForm.payment_method,
        trx_id: renewForm.trx_id,
        sender_phone: renewForm.sender_phone,
      });
      toast.success('Renewal request submitted! Super Admin will verify your TrxID shortly.');
      setRenewOpen(false);
      setRenewForm({
        billing_cycle: 'YEARLY',
        payment_method: 'BKASH',
        trx_id: '',
        sender_phone: '',
      });
      fetchLicense();
    } catch (err) {
      toast.error(err.message || 'Failed to submit renewal');
    } finally {
      setRenewSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const license = data?.license || {};
  const usage = data?.usage || { units_used: 0, max_units: null };
  const payments = data?.payments || [];

  const usagePct =
    usage.max_units && usage.max_units > 0
      ? Math.min(100, Math.round((usage.units_used / usage.max_units) * 100))
      : 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BadgeCheck className="h-6 w-6 text-primary" />
            Workspace License & Maintenance
          </h1>
          <p className="text-sm text-muted-foreground">
            View your maintenance subscription status, unit capacity, branding, and renewal history.
          </p>
        </div>
        {isOwner && (
          <Button onClick={() => setRenewOpen(true)} className="gap-2">
            <CreditCard className="h-4 w-4" />
            Renew Maintenance
          </Button>
        )}
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">License Status</CardTitle>
            {license.effective_status === 'ACTIVE' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : license.effective_status === 'GRACE' ? (
              <Clock className="h-4 w-4 text-amber-500" />
            ) : license.effective_status === 'READ_ONLY' ? (
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent className="space-y-1.5">
            <Badge variant="outline" className={`text-sm px-2.5 py-0.5 ${statusBadgeClass(license.effective_status)}`}>
              {license.effective_status || 'ACTIVE'}
            </Badge>
            <p className="text-xs text-muted-foreground">
              Cycle: <strong>{license.billing_cycle || 'YEARLY'}</strong> ({formatBDT(license.maintenance_fee)})
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Expiry Date</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-xl font-bold font-mono">
              {license.expires_at || '—'}
            </div>
            <p className="text-xs text-muted-foreground">
              {license.days_remaining !== null && license.days_remaining !== undefined
                ? license.days_remaining >= 0
                  ? `${license.days_remaining} day(s) remaining`
                  : `${Math.abs(license.days_remaining)} day(s) past expiry (Grace: ${license.grace_days ?? 7}d)`
                : 'Active workspace'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Unit Usage</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-xl font-bold font-mono">
              {usage.units_used} / {usage.max_units ?? 'Unlimited'}
            </div>
            {usage.max_units ? (
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    usagePct >= 90 ? 'bg-destructive' : usagePct >= 75 ? 'bg-amber-500' : 'bg-primary'
                  }`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No unit cap on your plan</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Workspace Branding (Owner Only Editable) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Workspace Branding</CardTitle>
          <CardDescription>
            Customize your property workspace name and logo URL.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleBrandingSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="workspace_name">Workspace Name</Label>
              <Input
                id="workspace_name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                disabled={!isOwner}
                required
                placeholder="e.g. GreenView Apartments"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="logo_url">Logo URL (Optional)</Label>
              <Input
                id="logo_url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                disabled={!isOwner}
                placeholder="https://example.com/logo.png"
              />
            </div>
            {isOwner && (
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" disabled={savingBranding}>
                  {savingBranding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Branding
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Maintenance Payment History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Maintenance Payment History</CardTitle>
          <CardDescription>
            Track your submitted renewal requests and Super Admin verification status.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method & TrxID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Admin Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No maintenance renewal payments recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(p.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm font-medium">{p.billing_cycle}</TableCell>
                      <TableCell className="font-semibold">{formatBDT(p.amount)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {p.payment_method}
                          </Badge>
                          <span className="font-mono text-xs">{p.trx_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusBadgeClass(p.status)}>
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {p.admin_note || '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Renew Maintenance Modal */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Renew Maintenance License</DialogTitle>
            <DialogDescription>
              Select a renewal plan, send payment via bKash/Nagad/Bank, and submit your Transaction ID.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenewSubmit} className="space-y-4">
            {/* Plan Selection */}
            <div className="space-y-2">
              <Label>Select Plan</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRenewForm({ ...renewForm, billing_cycle: 'MONTHLY' })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    renewForm.billing_cycle === 'MONTHLY'
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                      : 'border-border hover:bg-accent/40'
                  }`}
                >
                  <div className="text-xs font-medium text-muted-foreground">Monthly</div>
                  <div className="text-lg font-bold mt-0.5">৳1,000</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">30 days extension</div>
                </button>

                <button
                  type="button"
                  onClick={() => setRenewForm({ ...renewForm, billing_cycle: 'YEARLY' })}
                  className={`p-3 rounded-xl border text-left transition-all relative ${
                    renewForm.billing_cycle === 'YEARLY'
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                      : 'border-border hover:bg-accent/40'
                  }`}
                >
                  <Badge className="absolute -top-2 right-2 text-[9px] px-1.5 py-0 bg-emerald-600">
                    <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Save 2 Months
                  </Badge>
                  <div className="text-xs font-medium text-muted-foreground">Yearly</div>
                  <div className="text-lg font-bold mt-0.5">৳10,000</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">12 months extension</div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select
                  value={renewForm.payment_method}
                  onValueChange={(val) => setRenewForm({ ...renewForm, payment_method: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BKASH">bKash</SelectItem>
                    <SelectItem value="NAGAD">Nagad</SelectItem>
                    <SelectItem value="BANK">Bank Transfer</SelectItem>
                    <SelectItem value="CASH">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Sender Phone</Label>
                <Input
                  value={renewForm.sender_phone}
                  onChange={(e) => setRenewForm({ ...renewForm, sender_phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Transaction ID (TrxID) *</Label>
              <Input
                required
                value={renewForm.trx_id}
                onChange={(e) => setRenewForm({ ...renewForm, trx_id: e.target.value })}
                placeholder="e.g. BKA9X23LMN"
                className="font-mono"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenewOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={renewSubmitting}>
                {renewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Submit {formatBDT(selectedAmount)} Renewal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
