import React, { useState, useEffect, useCallback, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { toast } from 'sonner';
import {
  CreditCard,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  Download,
  Sparkles,
  ExternalLink,
  Upload,
  X,
  Image as ImageIcon,
} from 'lucide-react';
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
  getDocumentUrl,
} from '@/lib/utils';

export default function LicensePage() {
  const { user } = useAuth();
  const { isBn } = useWorkspaceLang();
  const isOwner = user?.role === 'OWNER';
  const qrRef = useRef(null);
  const logoInputRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('general');
  const [copiedKey, setCopiedKey] = useState(null);

  // Branding form
  const [workspaceName, setWorkspaceName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [savingBranding, setSavingBranding] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [dragOverLogo, setDragOverLogo] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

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

  const handleCopy = async (text, key, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(msg);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      toast.error(isBn ? 'কপি করা যায়নি' : 'Could not copy');
    }
  };

  const handleDownloadQr = (code) => {
    const svgEl = qrRef.current?.querySelector('svg');
    if (!svgEl) return;
    const source = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HomeBase-QR-${code || 'workspace'}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(isBn ? 'QR কোড ডাউনলোড হয়েছে' : 'QR code downloaded');
  };

  const handleLogoFile = async (file) => {
    if (!file || !isOwner) return;
    if (!file.type.startsWith('image/')) {
      toast.error(isBn ? 'শুধুমাত্র ছবির ফাইল (PNG, JPG, WEBP) আপলোড করুন' : 'Please upload an image file (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(isBn ? 'ফাইলের সাইজ ২ এমবি-এর কম হতে হবে' : 'Image must be under 2MB');
      return;
    }
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/license/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.logo_url || '';
      if (uploadedUrl) {
        setLogoUrl(uploadedUrl);
        setLogoImgFailed(false);
        toast.success(isBn ? 'লোগো আপলোড হয়েছে — সেভ করুন' : 'Logo uploaded — click Save Changes');
      }
    } catch (err) {
      toast.error(err.message || (isBn ? 'লোগো আপলোড ব্যর্থ হয়েছে' : 'Logo upload failed'));
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleBrandingSubmit = async (e) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      await api.patch('/license/branding', {
        workspace_name: workspaceName,
        logo_url: logoUrl,
      });
      toast.success(isBn ? 'সেটিংস সেভ হয়েছে' : 'Workspace details saved');
      fetchLicense();
    } catch (err) {
      toast.error(err.message || 'Failed to update workspace');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleSaveJoinCode = async (e) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,18}[A-Z0-9]$/.test(cleaned)) {
      toast.error(
        isBn
          ? 'জয়েন কোড ৪–২০ অক্ষরের হতে হবে (A-Z, 0-9, -)'
          : 'Join Code must be 4–20 chars (A–Z, 0–9, hyphens).'
      );
      return;
    }
    setSavingJoinCode(true);
    try {
      const res = await api.patch('/license/join-code', { join_code: cleaned });
      toast.success(
        isBn
          ? `জয়েন কোড আপডেট হয়েছে: ${res.data?.join_code || cleaned}`
          : `Join code updated to ${res.data?.join_code || cleaned}`
      );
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
      toast.success(
        isBn
          ? `নতুন জয়েন কোড: ${res.data?.join_code || ''}`
          : `New join code: ${res.data?.join_code || ''}`
      );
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
          ? 'রিনিউ অনুরোধ জমা হয়েছে! যাচাইয়ের পর মেয়াদ বাড়ানো হবে।'
          : 'Renewal submitted. We will verify your TrxID shortly.'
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
      <div className="space-y-4 max-w-5xl">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Skeleton className="lg:col-span-7 h-72 rounded-2xl" />
          <Skeleton className="lg:col-span-5 h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  const usage = data?.usage || { units_used: 0, max_units: null };
  const payments = data?.payments || [];
  const usagePct =
    usage.max_units && usage.max_units > 0
      ? Math.min(100, Math.round((usage.units_used / usage.max_units) * 100))
      : 0;

  const signupUrl = license.workspace_slug
    ? `${window.location.origin}/w/${encodeURIComponent(license.workspace_slug)}/register`
    : license.join_code
      ? `${window.location.origin}/register?join=${encodeURIComponent(license.join_code)}`
      : '';
  const loginUrl = license.workspace_slug
    ? `${window.location.origin}/w/${encodeURIComponent(license.workspace_slug)}/login`
    : license.join_code
      ? `${window.location.origin}/login?code=${encodeURIComponent(license.join_code)}`
      : '';

  const daysRemaining =
    license.days_remaining !== null && license.days_remaining !== undefined
      ? Number(license.days_remaining)
      : null;

  return (
    <div className="space-y-5 max-w-5xl">
      {/* 1. Unified Subscription Summary Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 className="text-[17px] font-bold text-[#0F172A]">
              {license.plan_name
                ? `${license.plan_name} ${isBn ? 'প্ল্যান' : 'Plan'}`
                : isBn
                  ? 'ওয়ার্কস্পেস লাইসেন্স'
                  : 'Workspace License'}
            </h2>
            <StatusBadge
              status={license.effective_status || 'ACTIVE'}
              label={formatHumanLabel(license.effective_status || 'ACTIVE')}
            />
            {license.id && (
              <span className="font-mono text-[12px] text-[#64748B]">
                {formatEntityId('license', license.id)}
              </span>
            )}
          </div>

          {isOwner && (
            <Button
              onClick={() => setRenewOpen(true)}
              className="gap-2 bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-9 px-4 text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <CreditCard className="h-3.5 w-3.5" />
              {isBn ? 'প্ল্যান রিনিউ করুন' : 'Renew Plan'}
            </Button>
          )}
        </div>

        {/* 3-Column Hairline Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] bg-[#F8FAFC]/60">
          <div className="px-5 py-3.5">
            <div className="text-[12px] text-[#64748B]">
              {isBn ? 'বিলিং চক্র' : 'Billing Cycle'}
            </div>
            <div className="text-[14.5px] font-semibold text-[#0F172A] mt-0.5 tabular-nums">
              {formatHumanLabel(license.billing_cycle || 'YEARLY')} ·{' '}
              {formatMoney(license.maintenance_fee)}
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-[12px] text-[#64748B]">
              {isBn ? 'মেয়াদ শেষ' : 'Valid Until'}
            </div>
            <div className="text-[14.5px] font-semibold text-[#0F172A] mt-0.5 tabular-nums flex items-center gap-2">
              <span>{license.expires_at || '—'}</span>
              {daysRemaining !== null && (
                <span
                  className={`text-[12px] font-medium ${
                    daysRemaining < 0
                      ? 'text-rose-600'
                      : daysRemaining <= 15
                        ? 'text-amber-600'
                        : 'text-[#64748B]'
                  }`}
                >
                  {daysRemaining >= 0
                    ? isBn
                      ? `(${daysRemaining} দিন বাকি)`
                      : `(${daysRemaining}d left)`
                    : isBn
                      ? `(${Math.abs(daysRemaining)} দিন অতিবাহিত)`
                      : `(${Math.abs(daysRemaining)}d overdue)`}
                </span>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="flex items-center justify-between text-[12px] text-[#64748B]">
              <span>{isBn ? 'ফ্ল্যাট ব্যবহার' : 'Flats Used'}</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {usage.units_used} / {usage.max_units ?? (isBn ? 'আনলিমিটেড' : 'Unlimited')}
              </span>
            </div>
            {usage.max_units ? (
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    usagePct >= 90 ? 'bg-amber-500' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            ) : (
              <div className="text-[12px] text-[#64748B] mt-1">
                {isBn ? 'কোনো লিমিট নেই' : 'No flat limit'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Clean Settings Tabs */}
      <div className="flex items-center gap-1 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors ${
            activeTab === 'general'
              ? 'border-[#0F766E] text-[#0F172A]'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          {isBn ? 'ওয়ার্কস্পেস ও জয়েন কোড' : 'Workspace & Join Code'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors inline-flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-[#0F766E] text-[#0F172A]'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <span>{isBn ? 'রিনিউ হিস্ট্রি' : 'Renewal History'}</span>
          {payments.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-[#F1F5F9] text-[#475569] tabular-nums">
              {payments.length}
            </span>
          )}
        </button>
      </div>

      {/* 3. Tab Content */}
      {activeTab === 'general' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Workspace Details + Join Code & Links */}
          <div className="lg:col-span-7 space-y-5">
            {/* Workspace Name & Logo */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-[15px] font-bold text-[#0F172A]">
                {isBn ? 'ওয়ার্কস্পেসের তথ্য' : 'Workspace Details'}
              </h3>
              <form onSubmit={handleBrandingSubmit} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="workspace_name" className="text-[12.5px] font-medium text-[#334155]">
                    {isBn ? 'বাড়ি / প্রতিষ্ঠানের নাম' : 'Workspace Name'}
                  </Label>
                  <Input
                    id="workspace_name"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    disabled={!isOwner}
                    required
                    placeholder="e.g. GreenView Apartments"
                    className="border-[#CBD5E1] rounded-xl h-10 text-[13.5px]"
                  />
                </div>

                {/* Workspace Logo: Drag & Drop + Preview + Optional URL */}
                <div className="space-y-2">
                  <Label htmlFor="logo_url" className="text-[12.5px] font-medium text-[#334155]">
                    {isBn ? 'ওয়ার্কস্পেস লোগো (ঐচ্ছিক)' : 'Workspace Logo (Optional)'}
                  </Label>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Live Logo Preview */}
                    <div className="relative h-16 w-16 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center shrink-0 overflow-hidden">
                      {logoUrl && !logoImgFailed ? (
                        <>
                          <img
                            src={getDocumentUrl(logoUrl)}
                            alt="Workspace logo"
                            onError={() => setLogoImgFailed(true)}
                            className="h-full w-full object-contain p-1.5"
                          />
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => {
                                setLogoUrl('');
                                setLogoImgFailed(false);
                              }}
                              title={isBn ? 'লোগো সরান' : 'Remove logo'}
                              className="absolute top-1 right-1 h-5 w-5 rounded-full bg-white/90 border border-[#CBD5E1] text-[#475569] hover:text-rose-600 flex items-center justify-center shadow-xs"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </>
                      ) : (
                        <ImageIcon className="h-6 w-6 text-[#94A3B8]" />
                      )}
                    </div>

                    {/* Drag & Drop Zone */}
                    {isOwner && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => !uploadingLogo && logoInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !uploadingLogo) {
                            e.preventDefault();
                            logoInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverLogo(true);
                        }}
                        onDragLeave={() => setDragOverLogo(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverLogo(false);
                          const file = e.dataTransfer?.files?.[0];
                          if (file) handleLogoFile(file);
                        }}
                        className={`flex-1 rounded-xl border border-dashed px-4 py-3 cursor-pointer transition-colors flex items-center gap-3 ${
                          dragOverLogo
                            ? 'border-[#0F766E] bg-[#F0FDFA]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC]/70 hover:border-[#0F766E] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleLogoFile(file);
                          }}
                        />
                        <div className="h-9 w-9 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[#0F766E] shrink-0">
                          {uploadingLogo ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 text-left">
                          <div className="text-[13px] font-semibold text-[#0F172A]">
                            {uploadingLogo
                              ? isBn
                                ? 'আপলোড হচ্ছে...'
                                : 'Uploading logo...'
                              : isBn
                                ? 'লোগো ড্র্যাগ করে ছাড়ুন বা ক্লিক করুন'
                                : 'Drag & drop logo here, or click to upload'}
                          </div>
                          <div className="text-[11.5px] text-[#64748B]">
                            PNG, JPG, WEBP · {isBn ? 'সর্বোচ্চ ২ এমবি' : 'Max 2MB'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Optional Direct URL Input */}
                  <Input
                    id="logo_url"
                    value={logoUrl}
                    onChange={(e) => {
                      setLogoUrl(e.target.value);
                      setLogoImgFailed(false);
                    }}
                    disabled={!isOwner}
                    placeholder={
                      isBn
                        ? 'অথবা সরাসরি লোগো লিংক পেস্ট করুন (https://...)'
                        : 'Or paste a direct logo URL (https://example.com/logo.png)'
                    }
                    className="border-[#CBD5E1] rounded-xl h-9 text-[12.5px] text-[#475569]"
                  />
                </div>

                {isOwner && (
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={savingBranding || uploadingLogo}
                      className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-9 px-4 text-[13px] font-semibold"
                    >
                      {savingBranding && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                      {isBn ? 'সেভ করুন' : 'Save Changes'}
                    </Button>
                  </div>
                )}
              </form>
            </section>

            {/* Join Code & Share Links */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-bold text-[#0F172A]">
                  {isBn ? 'ভাড়াটিয়া জয়েন কোড ও লিংক' : 'Tenant Join Code & Links'}
                </h3>
                {license.join_code && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        license.join_code,
                        'code',
                        isBn ? `কোড কপি হয়েছে: ${license.join_code}` : `Copied ${license.join_code}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F766E] hover:underline"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'code' ? (isBn ? 'কপি হয়েছে' : 'Copied') : license.join_code}
                  </button>
                )}
              </div>

              {isOwner && (
                <form onSubmit={handleSaveJoinCode} className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="custom_join_code"
                    value={joinCodeInput}
                    onChange={(e) =>
                      setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                    }
                    placeholder="HB-AZIZUL"
                    maxLength={20}
                    className="font-mono uppercase tracking-wider border-[#CBD5E1] rounded-xl h-9 text-[13.5px] sm:max-w-[220px]"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="submit"
                      disabled={savingJoinCode || !joinCodeInput.trim()}
                      className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl h-9 px-3.5 text-[12.5px] font-semibold whitespace-nowrap"
                    >
                      {savingJoinCode && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                      {isBn ? 'কোড সেভ' : 'Save Code'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={regeneratingCode}
                      onClick={handleRegenerateJoinCode}
                      className="gap-1.5 border-[#CBD5E1] rounded-xl h-9 px-3 text-[12.5px] font-medium text-[#334155] whitespace-nowrap"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${regeneratingCode ? 'animate-spin' : ''}`} />
                      {isBn ? 'নতুন কোড' : 'Regenerate'}
                    </Button>
                  </div>
                </form>
              )}

              {signupUrl && (
                <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
                  {/* Signup Link */}
                  <div className="space-y-1">
                    <div className="text-[12px] font-medium text-[#64748B]">
                      {isBn ? 'নতুন ভাড়াটিয়া রেজিস্ট্রেশন লিংক' : 'Tenant Signup Link'}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[12px] text-[#334155] truncate">
                        {signupUrl}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleCopy(
                            signupUrl,
                            'signup',
                            isBn ? 'রেজিস্ট্রেশন লিংক কপি হয়েছে' : 'Signup link copied'
                          )
                        }
                        className="h-9 px-3 gap-1.5 border-[#CBD5E1] rounded-xl text-[12.5px] text-[#0F172A] shrink-0"
                      >
                        {copiedKey === 'signup' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === 'signup' ? (isBn ? 'কপি' : 'Copied') : isBn ? 'কপি' : 'Copy'}
                      </Button>
                    </div>
                  </div>

                  {/* Login Link */}
                  <div className="space-y-1">
                    <div className="text-[12px] font-medium text-[#64748B]">
                      {isBn ? 'লগইন লিংক (ভাড়াটিয়া ও স্টাফ)' : 'Workspace Login Link'}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[12px] text-[#334155] truncate">
                        {loginUrl}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleCopy(
                            loginUrl,
                            'login',
                            isBn ? 'লগইন লিংক কপি হয়েছে' : 'Login link copied'
                          )
                        }
                        className="h-9 px-3 gap-1.5 border-[#CBD5E1] rounded-xl text-[12.5px] text-[#0F172A] shrink-0"
                      >
                        {copiedKey === 'login' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === 'login' ? (isBn ? 'কপি' : 'Copied') : isBn ? 'কপি' : 'Copy'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Building Lobby QR Card */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 flex flex-col items-center text-center">
            <div className="text-[14.5px] font-bold text-[#0F172A]">
              {isBn ? 'ভবনের লবি QR কোড' : 'Building Lobby QR'}
            </div>
            <p className="text-[12.5px] text-[#64748B] mt-1 max-w-[260px]">
              {isBn
                ? 'প্রিন্ট করে ভবনের নিচে লাগিয়ে রাখলে নতুন ভাড়াটিয়ারা স্ক্যান করে আবেদন করতে পারবে।'
                : 'Print for your building lobby or share via WhatsApp for direct tenant signup.'}
            </p>

            {signupUrl ? (
              <>
                <div
                  ref={qrRef}
                  className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-4"
                >
                  <QRCodeSVG
                    value={signupUrl}
                    size={168}
                    fgColor="#0F172A"
                    bgColor="#FFFFFF"
                    level="M"
                    includeMargin
                  />
                </div>

                <div className="mt-3 text-[13px] font-semibold text-[#0F172A]">
                  {license.workspace_name || 'HomeBase'}
                </div>
                {license.join_code && (
                  <div className="mt-1 font-mono text-[12px] font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-0.5 rounded-md">
                    {license.join_code}
                  </div>
                )}

                <div className="mt-4 w-full flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDownloadQr(license.join_code)}
                    className="flex-1 h-9 rounded-xl border-[#CBD5E1] text-[12.5px] font-semibold text-[#0F172A] gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isBn ? 'QR ডাউনলোড' : 'Download QR'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    asChild
                    className="h-9 px-3 rounded-xl border-[#CBD5E1] text-[12.5px] font-medium text-[#334155] gap-1"
                  >
                    <a href={signupUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                      {isBn ? 'দেখুন' : 'Open'}
                    </a>
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-[13px] text-[#64748B] w-full">
                {isBn ? 'কোনো জয়েন কোড নেই' : 'No join code available'}
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* Renewal History Tab */
        <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <TableHead className="text-[12px] font-semibold text-[#475569]">
                    {isBn ? 'আইডি' : 'ID'}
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
                    {isBn ? 'নোট' : 'Note'}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-[13.5px] text-[#64748B]">
                      {isBn
                        ? 'এখনো কোনো রিনিউ পেমেন্ট নেই।'
                        : 'No renewal payments yet.'}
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
        </section>
      )}

      {/* Renew Maintenance Modal */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-[#E2E8F0]">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? 'লাইসেন্স রিনিউ করুন' : 'Renew License'}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#64748B]">
              {isBn
                ? 'প্ল্যান বেছে নিয়ে bKash/Nagad/Bank-এ পেমেন্ট করে TrxID দিন।'
                : 'Choose a cycle, send payment via bKash/Nagad/Bank, and enter your TrxID.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenewSubmit} className="px-6 py-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-[12.5px] font-medium text-[#334155]">
                {isBn ? 'প্ল্যান নির্বাচন করুন' : 'Select Cycle'}
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRenewForm({ ...renewForm, billing_cycle: 'HALF_YEARLY' })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    renewForm.billing_cycle === 'HALF_YEARLY'
                      ? 'border-[#0F766E] bg-[#F0FDFA] ring-1 ring-[#0F766E]'
                      : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="text-[12px] font-medium text-[#64748B]">
                    {isBn ? '৬ মাস' : 'Half-Yearly'}
                  </div>
                  <div className="text-[18px] font-bold text-[#0F172A] mt-0.5 tabular-nums">
                    ৳{halfYearlyAmount.toLocaleString('en-IN')}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRenewForm({ ...renewForm, billing_cycle: 'YEARLY' })}
                  className={`p-3 rounded-xl border text-left transition-all relative ${
                    renewForm.billing_cycle === 'YEARLY'
                      ? 'border-[#0F766E] bg-[#F0FDFA] ring-1 ring-[#0F766E]'
                      : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {savingsAmount > 0 && (
                    <Badge className="absolute -top-2 right-2 text-[10px] px-1.5 py-0 bg-emerald-600">
                      <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Save ৳
                      {savingsAmount.toLocaleString('en-IN')}
                    </Badge>
                  )}
                  <div className="text-[12px] font-medium text-[#64748B]">
                    {isBn ? '১২ মাস' : 'Yearly'}
                  </div>
                  <div className="text-[18px] font-bold text-[#0F172A] mt-0.5 tabular-nums">
                    ৳{yearlyAmount.toLocaleString('en-IN')}
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[12.5px] font-medium text-[#334155]">
                  {isBn ? 'পেমেন্ট মাধ্যম' : 'Method'}
                </Label>
                <Select
                  value={renewForm.payment_method}
                  onValueChange={(val) => setRenewForm({ ...renewForm, payment_method: val })}
                >
                  <SelectTrigger className="rounded-xl border-[#CBD5E1]">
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
                <Label className="text-[12.5px] font-medium text-[#334155]">
                  {isBn ? 'প্রেরকের নম্বর' : 'Sender Phone'}
                </Label>
                <Input
                  value={renewForm.sender_phone}
                  onChange={(e) => setRenewForm({ ...renewForm, sender_phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="rounded-xl border-[#CBD5E1]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12.5px] font-medium text-[#334155]">
                Transaction ID (TrxID) *
              </Label>
              <Input
                required
                value={renewForm.trx_id}
                onChange={(e) => setRenewForm({ ...renewForm, trx_id: e.target.value })}
                placeholder="e.g. BKA9X23LMN"
                className="font-mono rounded-xl border-[#CBD5E1]"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenewOpen(false)}
                className="border-[#CBD5E1] rounded-xl"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={renewSubmitting}
                className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl"
              >
                {renewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {isBn
                  ? `${formatMoney(selectedAmount)} জমা দিন`
                  : `Submit ${formatMoney(selectedAmount)}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
