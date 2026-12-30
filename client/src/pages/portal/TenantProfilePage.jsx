import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatEntityId,
  formatMoney,
  formatDate,
  formatPaymentMethod,
  getDocumentUrl,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  Camera,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Calendar,
  FileText,
  Receipt,
  Wrench,
  KeyRound,
  Pencil,
  Loader2,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export default function TenantProfilePage() {
  const { user, refreshUser } = useAuth();
  const [record, setRecord] = useState(null);
  const [leaseData, setLeaseData] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const photoInputRef = useRef(null);

  const [form, setForm] = useState({
    phone: '',
    occupation: '',
    permanent_address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Family',
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [statusRes, leaseRes, payRes] = await Promise.allSettled([
        api.get('/portal/onboarding-status'),
        api.get('/portal/lease-details'),
        api.get('/portal/payments'),
      ]);

      if (statusRes.status === 'fulfilled') {
        const data = statusRes.value.data || null;
        setRecord(data);
        setPhotoError(false);
        if (data) {
          setForm({
            phone: data.phone || user?.phone || '',
            occupation: data.occupation || '',
            permanent_address: data.permanent_address || '',
            emergency_contact_name: data.emergency_contact_name || '',
            emergency_contact_phone: data.emergency_contact_phone || '',
            emergency_contact_relation: data.emergency_contact_relation || 'Family',
          });
        }
      } else {
        setLoadError(statusRes.reason?.message || 'Could not load resident profile');
      }

      if (leaseRes.status === 'fulfilled') {
        setLeaseData(leaseRes.value.data || null);
      }
      if (payRes.status === 'fulfilled') {
        const list = payRes.value.data?.data || payRes.value.data || [];
        setPayments(Array.isArray(list) ? list.filter((p) => !p.is_void) : []);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
      setLoadError(err.message || 'Could not load resident profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Photo must be 2MB or smaller');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Allowed photo formats: JPG, PNG, or WEBP');
      return;
    }

    const payload = new FormData();
    payload.append('file', file);
    try {
      setUploadingPhoto(true);
      await api.post('/portal/upload?type=photo', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPhotoError(false);
      toast.success('Profile photo updated');
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || 'Failed to upload profile photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanPhone = form.phone.trim();
    const cleanEmergencyPhone = form.emergency_contact_phone.trim();

    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      toast.error('Phone must be a valid 11-digit BD number (e.g. 01712345678)');
      return;
    }
    if (cleanEmergencyPhone && !BD_PHONE_REGEX.test(cleanEmergencyPhone)) {
      toast.error('Emergency contact phone must be a valid 11-digit BD number');
      return;
    }

    try {
      setSaving(true);
      await api.patch('/portal/profile', {
        phone: cleanPhone,
        occupation: form.occupation.trim(),
        permanent_address: form.permanent_address.trim(),
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: cleanEmergencyPhone,
        emergency_contact_relation: form.emergency_contact_relation.trim(),
      });
      toast.success('Profile contact details updated');
      setEditing(false);
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const lease = leaseData?.lease || null;
  const deposits = leaseData?.deposits || { security_balance: 0, advance_balance: 0 };

  const summaryFeed = useMemo(() => {
    const items = [];
    if (lease) {
      items.push({
        id: `lease-${lease.id}`,
        title: `Active lease ${formatEntityId('agreement', lease.id)} · Unit ${lease.unit_no}`,
        meta: `${formatDate(lease.start_date)} to ${formatDate(lease.end_date)}`,
        dot: 'bg-[#147A6E]',
      });
    }
    payments.slice(0, 3).forEach((p) => {
      items.push({
        id: `pay-${p.id}`,
        title: `Paid ${formatMoney(p.amount)} (${p.receipt_no || `REC-${p.id}`})`,
        meta: `${formatDate(p.paid_on)} · ${formatPaymentMethod(p.method)}`,
        dot: 'bg-[#10B981]',
      });
    });
    if (record?.emergency_contact_name) {
      items.push({
        id: 'ec',
        title: `Emergency Contact: ${record.emergency_contact_name}`,
        meta: `${record.emergency_contact_relation || 'Family'}${
          record.emergency_contact_phone ? ` · ${record.emergency_contact_phone}` : ''
        }`,
        dot: 'bg-[#17CF97]',
      });
    }
    return items.slice(0, 5);
  }, [lease, payments, record]);

  if (loading) {
    return (
      <div className="w-full space-y-5">
        <Skeleton className="h-[460px] rounded-2xl" />
      </div>
    );
  }

  const displayName = record?.full_name || user?.name || 'Resident Profile';
  const activePhotoUrl = record?.photo_url || user?.photo_url || null;
  const showPhoto = Boolean(activePhotoUrl && !photoError);
  const initials = String(displayName)
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="w-full space-y-5">
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchProfile}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* Main Signature 2-Column Rounded-2xl Profile Card */}
      <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Identity Column */}
          <div className="lg:col-span-4 space-y-5 lg:border-r lg:border-[#EEF2F6] lg:pr-8">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge
                status={record?.nid_verified ? 'ACTIVE' : 'PENDING'}
                label={record?.nid_verified ? 'NID Verified' : 'Pending Verification'}
              />
            </div>

            <div className="space-y-3">
              <div className="relative w-fit">
                {showPhoto ? (
                  <img
                    src={getDocumentUrl(activePhotoUrl)}
                    alt={displayName}
                    onError={() => setPhotoError(true)}
                    className="h-24 w-24 rounded-2xl object-cover border border-[#EEF2F6] shadow-sm"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-[#122D2D] to-[#147A6E] text-white text-2xl font-bold flex items-center justify-center shadow-sm">
                    {initials}
                  </div>
                )}

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                  title="Upload or change profile photo"
                  className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-full bg-[#147A6E] hover:bg-[#0F5E55] text-white border-2 border-white shadow-sm flex items-center justify-center disabled:opacity-60 transition-colors"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="text-[12px] font-semibold text-[#147A6E] hover:underline block"
              >
                {uploadingPhoto
                  ? 'Uploading photo...'
                  : activePhotoUrl
                    ? 'Change profile photo'
                    : 'Upload profile photo'}
              </button>

              <div>
                <h1 className="text-[22px] font-bold text-[#0F172A] leading-tight">
                  {displayName}
                </h1>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  {lease
                    ? `Unit ${lease.unit_no} · ${lease.building_name}`
                    : record?.applied_building_name
                      ? `Applied: ${record.applied_building_name}`
                      : 'Resident Account'}
                </p>
              </div>
            </div>

            {/* Clean Icon List */}
            <div className="space-y-2.5 text-[12.5px] text-[#475569] pt-1">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#147A6E] shrink-0" />
                <span>
                  ID:{' '}
                  <strong className="font-mono text-[#0F172A]">
                    {record?.id ? formatEntityId('tenant', record.id) : '—'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="h-4 w-4 text-[#147A6E] shrink-0" />
                <span className="truncate text-[#0F766E] font-medium">
                  {user?.email || record?.email || '—'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#147A6E] shrink-0" />
                <span className="font-mono">{record?.phone || user?.phone || '—'}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5" />
                <span>{record?.permanent_address || 'Address not provided'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-[#147A6E] shrink-0" />
                <span>
                  NID:{' '}
                  <span className="font-mono text-[#0F172A]">
                    {record?.nid_number || '—'}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-[#147A6E] shrink-0" />
                <span>
                  Move-in:{' '}
                  {lease?.start_date ? formatDate(lease.start_date) : 'Pending assignment'}
                </span>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="w-full h-10 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold gap-2"
            >
              {editing ? (
                <>
                  <X className="h-4 w-4" /> Close Edit Form
                </>
              ) : (
                <>
                  <Pencil className="h-4 w-4" /> Edit Contact &amp; Emergency Details
                </>
              )}
            </Button>
          </div>

          {/* Right KPIs, Summary Feed & Shortcuts */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            {/* 4 Executive Teal Bordered KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#334155]">
                    Monthly Rent
                  </span>
                  <span className="h-7 w-7 rounded-lg bg-[#F0FDFA] text-[#147A6E] flex items-center justify-center shrink-0">
                    <Receipt className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="text-[18px] font-bold text-[#0F172A] tabular-nums mt-2">
                  {formatMoney(lease?.monthly_rent || 0)}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#334155]">
                    Security
                  </span>
                  <span className="h-7 w-7 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="text-[18px] font-bold text-[#059669] tabular-nums mt-2">
                  {formatMoney(deposits.security_balance || 0)}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#334155]">
                    Advance
                  </span>
                  <span className="h-7 w-7 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center shrink-0">
                    <Wallet className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="text-[18px] font-bold text-[#0F172A] tabular-nums mt-2">
                  {formatMoney(deposits.advance_balance || 0)}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#334155]">
                    Active Lease
                  </span>
                  <span className="h-7 w-7 rounded-lg bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="text-[17px] font-bold text-[#0F766E] font-mono mt-2">
                  {lease ? formatEntityId('agreement', lease.id) : '—'}
                </div>
              </div>
            </div>

            {/* Visible Emergency Contact Block */}
            {!editing && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                      Emergency Contact
                    </div>
                    {record?.emergency_contact_name ? (
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
                        <span className="font-bold text-[#0F172A]">
                          {record.emergency_contact_name}
                        </span>
                        {record.emergency_contact_relation && (
                          <span className="text-[#475569]">
                            ({record.emergency_contact_relation})
                          </span>
                        )}
                        {record.emergency_contact_phone && (
                          <a
                            href={`tel:${record.emergency_contact_phone}`}
                            className="font-mono font-semibold text-[#0F766E] hover:underline"
                          >
                            {record.emergency_contact_phone}
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-[12.5px] text-[#475569] mt-0.5">
                        Not added yet — click Edit to add an emergency contact for safety.
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(true)}
                  className="h-8 rounded-lg border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold shrink-0"
                >
                  {record?.emergency_contact_name ? 'Update' : 'Add Contact'}
                </Button>
              </div>
            )}

            {/* Inline Edit Form (when toggled) OR Recent Summary List */}
            {editing ? (
              <form
                onSubmit={handleSave}
                className="rounded-2xl border border-[#EEF2F6] bg-[#F4F7FA]/60 p-5 space-y-4"
              >
                <div>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    Edit Contact &amp; Emergency Details
                  </h2>
                  <p className="text-[11.5px] text-[#475569]">
                    Your verified NID, legal name, and active lease stay locked and safe.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="tp_phone" className="text-xs font-semibold">
                      Mobile Phone (01XXXXXXXXX) *
                    </Label>
                    <Input
                      id="tp_phone"
                      required
                      className="bg-white font-mono"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="01712345678"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tp_occ" className="text-xs font-semibold">
                      Occupation / Workplace
                    </Label>
                    <Input
                      id="tp_occ"
                      className="bg-white"
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      placeholder="e.g. Software Engineer"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="tp_addr" className="text-xs font-semibold">
                    Permanent Address
                  </Label>
                  <Textarea
                    id="tp_addr"
                    rows={2}
                    className="bg-white"
                    value={form.permanent_address}
                    onChange={(e) => setForm({ ...form, permanent_address: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EEF2F6]">
                  <div className="space-y-1">
                    <Label htmlFor="tp_ec_name" className="text-xs font-semibold">
                      Emergency Contact
                    </Label>
                    <Input
                      id="tp_ec_name"
                      className="bg-white"
                      value={form.emergency_contact_name}
                      onChange={(e) =>
                        setForm({ ...form, emergency_contact_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tp_ec_phone" className="text-xs font-semibold">
                      Phone
                    </Label>
                    <Input
                      id="tp_ec_phone"
                      className="bg-white font-mono"
                      placeholder="017XXXXXXXX"
                      value={form.emergency_contact_phone}
                      onChange={(e) =>
                        setForm({ ...form, emergency_contact_phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tp_ec_rel" className="text-xs font-semibold">
                      Relationship
                    </Label>
                    <Input
                      id="tp_ec_rel"
                      className="bg-white"
                      value={form.emergency_contact_relation}
                      onChange={(e) =>
                        setForm({ ...form, emergency_contact_relation: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditing(false)}
                    className="rounded-xl bg-white"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-xl gap-2"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <h2 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#147A6E]" />
                  Recent Lease &amp; Billing Summary
                </h2>
                {summaryFeed.length === 0 ? (
                  <div className="rounded-xl bg-[#F4F7FA] p-6 text-center text-[12.5px] text-[#475569]">
                    No lease or payment history recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {summaryFeed.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#F4F7FA] px-4 py-3 flex items-start gap-3"
                      >
                        <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${item.dot}`} />
                        <div>
                          <div className="text-[13px] font-semibold text-[#0F172A]">
                            {item.title}
                          </div>
                          <div className="text-[11.5px] text-[#475569] mt-0.5">{item.meta}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Shortcut Pills */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EEF2F6]">
              <Link
                to="/portal/lease"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#147A6E]/40 hover:bg-[#E6F4F2]/40 text-[12.5px] font-medium text-[#334155] transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-[#147A6E]" /> My Lease
              </Link>
              <Link
                to="/portal/invoices"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#147A6E]/40 hover:bg-[#E6F4F2]/40 text-[12.5px] font-medium text-[#334155] transition-colors"
              >
                <Receipt className="h-3.5 w-3.5 text-[#147A6E]" /> Bills &amp; Receipts
              </Link>
              <Link
                to="/portal/service-desk"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#147A6E]/40 hover:bg-[#E6F4F2]/40 text-[12.5px] font-medium text-[#334155] transition-colors"
              >
                <Wrench className="h-3.5 w-3.5 text-[#147A6E]" /> Service Desk
              </Link>
              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#147A6E]/40 hover:bg-[#E6F4F2]/40 text-[12.5px] font-medium text-[#334155] transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#147A6E]" /> Change Password
              </button>
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordModal open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
