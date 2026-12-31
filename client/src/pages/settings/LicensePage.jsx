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
  RefreshCw,
  QrCode,
} from 'lucide-react';
import WorkspaceJoinShare from '@/components/common/WorkspaceJoinShare';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
import {
  formatEntityId,
  formatMoney,
  formatHumanLabel,
  formatPaymentMethod,
} from '@/lib/utils';

export default function LicensePage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Branding form
  const [workspaceName, setWorkspaceName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [savingBranding, setSavingBranding] = useState(false);

  // Join code form
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [savingJoinCode, setSavingJoinCode] = useState(false);
  const [regeneratingCode, setRegeneratingCode] = useState(false);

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
        setJoinCodeInput(res.data.license.join_code || '');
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

  const handleSaveJoinCode = async (e) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,18}[A-Z0-9]$/.test(cleaned)) {
      toast.error('Join Code must be 4–20 chars (uppercase letters, numbers, and hyphens).');
      return;
    }
    setSavingJoinCode(true);
    try {
      const res = await api.patch('/license/join-code', { join_code: cleaned });
      toast.success(`Join Code updated to ${res.data?.join_code || cleaned}`);
      fetchLicense();
    } catch (err) {
      toast.error(err.message || 'Failed to update Join Code');
    } finally {
      setSavingJoinCode(false);
    }
  };

  const handleRegenerateJoinCode = async () => {
    setRegeneratingCode(true);
    try {
      const res = await api.patch('/license/join-code', { regenerate: true });
      toast.success(`Generated new Join Code: ${res.data?.join_code || ''}`);
      fetchLicense();
    } catch (err) {
      toast.error(err.message || 'Failed to regenerate Join Code');
    } finally {
      setRegeneratingCode(false);
    }
  };

  const license = data?.license || {};

  const halfYearlyAmount =
    license?.half_yearly_fee != null && Number(license.half_yearly_fee) > 0
      ? Number(license.half_yearly_fee)
      : license?.billing_cycle === 'HALF_YEARLY'
      ? Number(license?.maintenance_fee || 0)
      : Math.round(Number(license?.maintenance_fee || 0) / 2);

  const yearlyAmount =
    license?.yearly_fee != null && Number(license.yearly_fee) > 0
      ? Number(license.yearly_fee)
      : license?.billing_cycle === 'HALF_YEARLY'
      ? Number(license?.maintenance_fee || 0) * 2
      : Number(license?.maintenance_fee || 0);

  const selectedAmount =
    renewForm.billing_cycle === 'HALF_YEARLY' ? halfYearlyAmount : yearlyAmount;
  const savingsAmount = Math.max(0, halfYearlyAmount * 2 - yearlyAmount);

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

  const usage = data?.usage || { units_used: 0, max_units: null };
  const payments = data?.payments || [];

  const usagePct =
    usage.max_units && usage.max_units > 0
      ? Math.min(100, Math.round((usage.units_used / usage.max_units) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[16px] font-bold text-[#0F172A] flex items-center gap-2 flex-wrap">
            Workspace License &amp; Maintenance
            {license.id && (
              <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] border border-[#147A6E]/20">
                {formatEntityId('license', license.id)}
              </span>
            )}
            {license.plan_name && (
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200">
                {license.plan_name} Plan
              </span>
            )}
          </h1>
          <p className="text-[11px] text-[#475569]">
            View your maintenance subscription status, unit capacity, branding, and renewal history.
          </p>
        </div>
        {isOwner && (
          <Button
            onClick={() => setRenewOpen(true)}
            className="gap-2 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
          >
            <CreditCard className="h-4 w-4" />
            Renew Maintenance
          </Button>
        )}
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <KpiCard
          label="LICENSE STATUS"
          value={formatHumanLabel(license.effective_status || 'ACTIVE')}
          subtitle={`Cycle: ${formatHumanLabel(license.billing_cycle || 'YEARLY')} (${formatMoney(license.maintenance_fee)})`}
          icon={CheckCircle2}
          accent={license.effective_status === 'ACTIVE' ? 'emerald' : 'amber'}
        />
        <KpiCard
          label="EXPIRY DATE"
          value={license.expires_at || '—'}
          subtitle={
            license.days_remaining !== null && license.days_remaining !== undefined
              ? license.days_remaining >= 0
                ? `${license.days_remaining} day(s) remaining`
                : `${Math.abs(license.days_remaining)} day(s) past expiry (Grace: ${license.grace_days ?? 7}d)`
              : 'Active workspace'
          }
          icon={Calendar}
          accent="blue"
        />
        <KpiCard
          label="UNIT USAGE"
          value={`${usage.units_used} / ${usage.max_units ?? 'Unlimited'}`}
          subtitle={usage.max_units ? `${usagePct}% capacity utilized` : 'No unit cap on your plan'}
          icon={Building2}
          accent="teal"
        />
      </div>

      {/* Workspace Join Code & QR Sharing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#147A6E]" />
            Workspace Join Code &amp; Resident Onboarding QR
          </CardTitle>
          <CardDescription>
            Prospective tenants need this code (or your QR/signup link) to view your buildings and submit residency applications privately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <WorkspaceJoinShare
            joinCode={license.join_code}
            workspaceName={license.workspace_name}
            workspaceSlug={license.workspace_slug}
          />

          {isOwner && (
            <form
              onSubmit={handleSaveJoinCode}
              className="pt-4 border-t border-[#E5EAEB] flex flex-col sm:flex-row sm:items-end gap-3"
            >
              <div className="space-y-1.5 flex-1 max-w-xs">
                <Label htmlFor="custom_join_code">Customize Join Code (4–20 chars)</Label>
                <Input
                  id="custom_join_code"
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                  }
                  placeholder="HB-AZIZUL"
                  maxLength={20}
                  className="font-mono uppercase tracking-wider"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={savingJoinCode || !joinCodeInput.trim()}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
                  {savingJoinCode && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Code
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={regeneratingCode}
                  onClick={handleRegenerateJoinCode}
                  className="gap-1.5 border-[#E5EAEB]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${regeneratingCode ? 'animate-spin' : ''}`} />
                  Regenerate
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Workspace Branding (Owner Only Editable) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Workspace Branding</CardTitle>
          <CardDescription>
            Customize your property workspace name and logo URL.
            {license.workspace_slug && (
              <>
                {' '}
                Your permanent URLs (<span className="font-mono text-[#147A6E]">/w/{license.workspace_slug}/register</span> and{' '}
                <span className="font-mono text-[#147A6E]">/w/{license.workspace_slug}/login</span>) and printed QR codes never break when you rename your workspace.
              </>
            )}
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
                <Button
                  type="submit"
                  disabled={savingBranding}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                >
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
                  <TableHead>Renewal ID</TableHead>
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
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No maintenance renewal payments recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs font-medium text-[#475569] whitespace-nowrap">
                        {formatEntityId('renewal', p.id)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(p.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm font-medium">{formatHumanLabel(p.billing_cycle)}</TableCell>
                      <TableCell className="font-semibold tabular-nums">{formatMoney(p.amount)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status="ACTIVE" label={formatPaymentMethod(p.payment_method)} />
                          <span className="font-mono text-xs">{p.trx_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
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
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Renew Maintenance License
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Select a renewal plan, send payment via bKash/Nagad/Bank, and submit your Transaction ID.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenewSubmit} className="px-6 py-4 space-y-4">
            {/* Plan Selection */}
            <div className="space-y-2">
              <Label>Select Plan</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRenewForm({ ...renewForm, billing_cycle: 'HALF_YEARLY' })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    renewForm.billing_cycle === 'HALF_YEARLY'
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                      : 'border-border hover:bg-accent/40'
                  }`}
                >
                  <div className="text-xs font-medium text-muted-foreground">Half-Yearly (6 Months)</div>
                  <div className="text-lg font-bold mt-0.5 tabular-nums">
                    ৳{halfYearlyAmount.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">6 months extension</div>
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
                  {savingsAmount > 0 && (
                    <Badge className="absolute -top-2 right-2 text-[9px] px-1.5 py-0 bg-emerald-600">
                      <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Save ৳
                      {savingsAmount.toLocaleString('en-IN')}
                    </Badge>
                  )}
                  <div className="text-xs font-medium text-muted-foreground">Yearly (12 Months)</div>
                  <div className="text-lg font-bold mt-0.5 tabular-nums">
                    ৳{yearlyAmount.toLocaleString('en-IN')}
                  </div>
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

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button type="button" variant="outline" onClick={() => setRenewOpen(false)} className="border-[#E5EAEB]">
                Cancel
              </Button>
              <Button type="submit" disabled={renewSubmitting} className="bg-[#147A6E] hover:bg-[#0F5E55] text-white">
                {renewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Submit {formatMoney(selectedAmount)} Renewal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
