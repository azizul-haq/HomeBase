import React, { useState, useEffect, useCallback } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
  const { isBn } = useWorkspaceLang();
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
      toast.success(isBn ? 'ওয়ার্কস্পেসের নাম ও লোগো আপডেট হয়েছে' : 'Workspace branding updated');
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
      toast.success(
        isBn
          ? 'রিনিউ অনুরোধ জমা হয়েছে! অ্যাডমিন যাচাই করে সক্রিয় করবেন।'
          : 'Renewal request submitted! Super Admin will verify your TrxID shortly.'
      );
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
      <div className="space-y-5 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-bold text-[#0F172A] flex items-center gap-2 flex-wrap">
            {isBn ? 'লাইসেন্স ও ওয়ার্কস্পেস সেটিংস' : 'Workspace License & Settings'}
            {license.id && (
              <span className="inline-flex items-center rounded-lg bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#334155] border border-[#E2E8F0]">
                {formatEntityId('license', license.id)}
              </span>
            )}
            {license.plan_name && (
              <span className="inline-flex items-center rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F766E] border border-[#99F6E4]">
                {license.plan_name} {isBn ? 'প্ল্যান' : 'Plan'}
              </span>
            )}
          </h1>
          <p className="text-[13px] text-[#64748B] mt-0.5">
            {isBn
              ? 'মেয়াদ, ফ্ল্যাট লিমিট, ভাড়াটিয়া জয়েন কোড ও ওয়ার্কস্পেসের নাম পরিচালনা করুন।'
              : 'Manage your subscription, flat capacity, tenant join code, and workspace name.'}
          </p>
        </div>
        {isOwner && (
          <Button
            onClick={() => setRenewOpen(true)}
            className="gap-2 bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-10 px-4 text-[13.5px] font-semibold whitespace-nowrap shrink-0"
          >
            <CreditCard className="h-4 w-4" />
            {isBn ? 'প্ল্যান রিনিউ করুন' : 'Renew Plan'}
          </Button>
        )}
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <KpiCard
          label={isBn ? 'লাইসেন্স স্ট্যাটাস' : 'LICENSE STATUS'}
          value={formatHumanLabel(license.effective_status || 'ACTIVE')}
          subtitle={`${isBn ? 'চক্র' : 'Cycle'}: ${formatHumanLabel(license.billing_cycle || 'YEARLY')} (${formatMoney(license.maintenance_fee)})`}
          icon={CheckCircle2}
          accent={license.effective_status === 'ACTIVE' ? 'emerald' : 'amber'}
        />
        <KpiCard
          label={isBn ? 'মেয়াদ শেষের তারিখ' : 'EXPIRY DATE'}
          value={license.expires_at || '—'}
          subtitle={
            license.days_remaining !== null && license.days_remaining !== undefined
              ? license.days_remaining >= 0
                ? isBn
                  ? `${license.days_remaining} দিন বাকি আছে`
                  : `${license.days_remaining} day(s) remaining`
                : isBn
                  ? `মেয়াদ শেষ হয়েছে ${Math.abs(license.days_remaining)} দিন আগে`
                  : `${Math.abs(license.days_remaining)} day(s) past expiry (Grace: ${license.grace_days ?? 7}d)`
              : isBn
                ? 'সক্রিয় ওয়ার্কস্পেস'
                : 'Active workspace'
          }
          icon={Calendar}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'ফ্ল্যাট ব্যবহার' : 'FLAT CAPACITY'}
          value={`${usage.units_used} / ${usage.max_units ?? (isBn ? 'আনলিমিটেড' : 'Unlimited')}`}
          subtitle={
            usage.max_units
              ? isBn
                ? `${usagePct}% ব্যবহার হয়েছে`
                : `${usagePct}% capacity used`
              : isBn
                ? 'এই প্ল্যানে কোনো লিমিট নেই'
                : 'No flat limit on your plan'
          }
          icon={Building2}
          accent="teal"
        />
      </div>

      {/* Workspace Join Code & QR Sharing */}
      <Card className="rounded-2xl border-[#E2E8F0] shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-[16px] font-bold text-[#0F172A] flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#0F766E]" />
            {isBn ? 'ভাড়াটিয়া জয়েন কোড ও QR কোড' : 'Tenant Join Code & Onboarding QR'}
          </CardTitle>
          <CardDescription className="text-[13px] text-[#64748B]">
            {isBn
              ? 'নতুন ভাড়াটিয়ারা এই কোড বা QR স্ক্যান করে সরাসরি আপনার ভবনে অ্যাকাউন্ট খুলতে পারবে।'
              : 'Share this code or QR with new tenants so they can register directly under your buildings.'}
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
              className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end gap-3"
            >
              <div className="space-y-1.5 flex-1 max-w-xs">
                <Label htmlFor="custom_join_code" className="text-[13px] font-semibold text-[#334155]">
                  {isBn ? 'কাস্টম জয়েন কোড (৪–২০ অক্ষর)' : 'Custom Join Code (4–20 chars)'}
                </Label>
                <Input
                  id="custom_join_code"
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                  }
                  placeholder="HB-AZIZUL"
                  maxLength={20}
                  className="font-mono uppercase tracking-wider border-[#CBD5E1] rounded-xl h-10"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={savingJoinCode || !joinCodeInput.trim()}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-10 px-4 text-[13px] font-semibold whitespace-nowrap"
                >
                  {savingJoinCode && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {isBn ? 'কোড সেভ করুন' : 'Save Code'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={regeneratingCode}
                  onClick={handleRegenerateJoinCode}
                  className="gap-1.5 border-[#CBD5E1] rounded-xl h-10 px-4 text-[13px] font-semibold text-[#334155] whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${regeneratingCode ? 'animate-spin' : ''}`} />
                  {isBn ? 'নতুন কোড' : 'Regenerate'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Workspace Branding (Owner Only Editable) */}
      <Card className="rounded-2xl border-[#E2E8F0] shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-[16px] font-bold text-[#0F172A]">
            {isBn ? 'ওয়ার্কস্পেস নাম ও লোগো' : 'Workspace Name & Logo'}
          </CardTitle>
          <CardDescription className="text-[13px] text-[#64748B]">
            {isBn
              ? 'আপনার বাড়ি বা প্রপার্টির নাম এবং লোগো লিংক এখানে পরিবর্তন করতে পারবেন।'
              : 'Customize your property workspace name and logo URL.'}
            {license.workspace_slug && (
              <>
                {' '}
                {isBn ? 'স্থায়ী লিংক:' : 'Permanent URLs:'}{' '}
                <span className="font-mono text-[#0F766E]">/w/{license.workspace_slug}/register</span>{' '}
                &amp;{' '}
                <span className="font-mono text-[#0F766E]">/w/{license.workspace_slug}/login</span>.
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleBrandingSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="workspace_name" className="text-[13px] font-semibold text-[#334155]">
                {isBn ? 'ওয়ার্কস্পেসের নাম' : 'Workspace Name'}
              </Label>
              <Input
                id="workspace_name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                disabled={!isOwner}
                required
                placeholder="e.g. GreenView Apartments"
                className="border-[#CBD5E1] rounded-xl h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="logo_url" className="text-[13px] font-semibold text-[#334155]">
                {isBn ? 'লোগো লিংক (ঐচ্ছিক)' : 'Logo URL (Optional)'}
              </Label>
              <Input
                id="logo_url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                disabled={!isOwner}
                placeholder="https://example.com/logo.png"
                className="border-[#CBD5E1] rounded-xl h-10"
              />
            </div>
            {isOwner && (
              <div className="md:col-span-2 flex justify-end">
                <Button
                  type="submit"
                  disabled={savingBranding}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-10 px-5 text-[13.5px] font-semibold"
                >
                  {savingBranding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {isBn ? 'সেভ করুন' : 'Save Changes'}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Maintenance Payment History */}
      <Card className="rounded-2xl border-[#E2E8F0] shadow-xs overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-[16px] font-bold text-[#0F172A]">
            {isBn ? 'রিনিউ পেমেন্ট হিস্ট্রি' : 'Renewal Payment History'}
          </CardTitle>
          <CardDescription className="text-[13px] text-[#64748B]">
            {isBn
              ? 'আপনার জমা দেওয়া রিনিউ পেমেন্ট এবং যাচাইয়ের অবস্থা এখানে দেখুন।'
              : 'Track your submitted renewal payments and verification status.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F8FAFC] border-y border-[#E2E8F0]">
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'রিনিউ আইডি' : 'Renewal ID'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'তারিখ' : 'Date'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'প্ল্যান' : 'Plan'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'পরিমাণ' : 'Amount'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'মাধ্যম ও TrxID' : 'Method & TrxID'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'অবস্থা' : 'Status'}
                  </TableHead>
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'নোট' : 'Admin Note'}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-[13.5px] text-[#64748B]">
                      {isBn
                        ? 'এখনো কোনো রিনিউ পেমেন্ট রেকর্ড করা হয়নি।'
                        : 'No renewal payments recorded yet.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id} className="text-[13.5px] hover:bg-[#F8FAFC]">
                      <TableCell className="font-mono text-[12.5px] font-medium text-[#64748B] whitespace-nowrap">
                        {formatEntityId('renewal', p.id)}
                      </TableCell>
                      <TableCell className="text-[13px] text-[#64748B] whitespace-nowrap">
                        {new Date(p.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium text-[#0F172A]">
                        {formatHumanLabel(p.billing_cycle)}
                      </TableCell>
                      <TableCell className="font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(p.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <StatusBadge status="ACTIVE" label={formatPaymentMethod(p.payment_method)} />
                          <span className="font-mono text-[12.5px] text-[#334155]">{p.trx_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                      <TableCell className="text-[13px] text-[#64748B]">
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
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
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

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button type="button" variant="outline" onClick={() => setRenewOpen(false)} className="border-[#CBD5E1] rounded-xl">
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={renewSubmitting} className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl">
                {renewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {isBn
                  ? `${formatMoney(selectedAmount)} রিনিউ জমা দিন`
                  : `Submit ${formatMoney(selectedAmount)} Renewal`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
