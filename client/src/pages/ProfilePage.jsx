import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatActivityEntityId,
  formatDate,
  formatEntityId,
  formatHumanLabel,
  getDocumentUrl,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  DoorOpen,
  FileText,
  History,
  KeyRound,
  Loader2,
  Mail,
  MessageSquareWarning,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

const PERMISSION_META = {
  'building.manage': { label: 'Buildings', cls: 'bg-[#F0FDFA] text-[#147A6E] border-[#99F6E4]' },
  'unit.manage': { label: 'Units & Occupancy', cls: 'bg-[#F0FDFA] text-[#147A6E] border-[#99F6E4]' },
  'tenant.manage': { label: 'Tenants & KYC', cls: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]' },
  'agreement.manage': { label: 'Lease Agreements', cls: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]' },
  'meter.enter': { label: 'Meter Readings', cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]' },
  'invoice.manage': { label: 'Billing & Invoices', cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' },
  'payment.collect': { label: 'Collect Payments', cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' },
  'payment.void': { label: 'Void Payments', cls: 'bg-[#FFF1F2] text-[#E11D48] border-[#FECDD3]' },
  'expense.manage': { label: 'Property Expenses', cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' },
  'report.view': { label: 'Reports & Analytics', cls: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]' },
  'maintenance.manage': { label: 'Maintenance Tickets', cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]' },
  'complaint.manage': { label: 'Resident Complaints', cls: 'bg-[#FFF1F2] text-[#E11D48] border-[#FECDD3]' },
  'notice.manage': { label: 'Building Notices', cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]' },
};

const ROLE_BADGE_MAP = {
  OWNER: {
    label: 'Owner · Administrator',
    cls: 'bg-[#F0FDFA] text-[#147A6E] border-[#99F6E4]',
  },
  MANAGER: {
    label: 'Property Manager',
    cls: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]',
  },
  MAINTENANCE_STAFF: {
    label: 'Maintenance Staff',
    cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  },
};

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [copiedJoin, setCopiedJoin] = useState(false);
  const photoInputRef = useRef(null);

  const [form, setForm] = useState({ name: '', phone: '' });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await api.get('/auth/profile');
      const data = res?.data || null;
      setProfile(data);
      setPhotoError(false);
      if (data) {
        setForm({
          name: data.name || '',
          phone: data.phone || '',
        });
      }
    } catch (err) {
      setLoadError(err.message || 'Could not load your profile.');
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

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Profile photo must be 5MB or smaller.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Allowed image formats: JPG, PNG, or WEBP.');
      return;
    }

    const payload = new FormData();
    payload.append('file', file);
    try {
      setUploadingPhoto(true);
      await api.post('/auth/profile/photo', payload, {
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();

    if (cleanName.length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    if (cleanPhone && !BD_PHONE_REGEX.test(cleanPhone)) {
      toast.error('Phone must be a valid 11-digit BD number (e.g. 01712345678).');
      return;
    }

    try {
      setSaving(true);
      await api.patch('/auth/profile', {
        name: cleanName,
        phone: cleanPhone,
      });
      toast.success('Profile updated');
      setEditing(false);
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJoinCode = async () => {
    const code = profile?.join_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedJoin(true);
      toast.success(`Copied Join Code: ${code}`);
      setTimeout(() => setCopiedJoin(false), 2000);
    } catch (_) {
      toast.error('Could not copy Join Code');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <Skeleton className="h-[480px] rounded-2xl" />
      </div>
    );
  }

  const displayName = profile?.name || user?.name || 'Workspace User';
  const roleVariant = profile?.role_variant || profile?.role || user?.role || 'MANAGER';
  const roleMeta = ROLE_BADGE_MAP[roleVariant] || ROLE_BADGE_MAP.MANAGER;
  const formattedId = profile?.id
    ? formatEntityId(profile.role === 'OWNER' ? 'user' : 'staff', profile.id)
    : '—';
  const activePhoto = profile?.photo_url || user?.photo_url || null;
  const showPhoto = Boolean(activePhoto && !photoError);
  const stats = profile?.stats || {};
  const permissions = Array.isArray(profile?.permissions) ? profile.permissions : [];
  const recentActivity = Array.isArray(profile?.recent_activity) ? profile.recent_activity : [];

  const kpiTiles =
    roleVariant === 'OWNER'
      ? [
          {
            label: 'Buildings',
            value: stats.total_buildings ?? 0,
            icon: Building2,
            chip: 'bg-[#F0FDFA] text-[#147A6E]',
          },
          {
            label: 'Total Units',
            value: stats.total_units ?? 0,
            icon: DoorOpen,
            chip: 'bg-[#F0FDFA] text-[#147A6E]',
          },
          {
            label: 'Active Tenants',
            value: stats.active_tenants ?? 0,
            icon: Users,
            chip: 'bg-[#F0F9FF] text-[#0284C7]',
          },
          {
            label: 'Staff Members',
            value: stats.staff_count ?? 0,
            icon: ShieldCheck,
            chip: 'bg-[#F5F3FF] text-[#7C3AED]',
          },
        ]
      : roleVariant === 'MAINTENANCE_STAFF'
        ? [
            {
              label: 'Open Tickets',
              value: stats.open_maintenance ?? 0,
              icon: Wrench,
              chip: 'bg-[#FFFBEB] text-[#D97706]',
            },
            {
              label: 'In Progress',
              value: stats.in_progress_maintenance ?? 0,
              icon: RefreshCw,
              chip: 'bg-[#F0F9FF] text-[#0284C7]',
            },
            {
              label: 'Resolved',
              value: stats.resolved_maintenance ?? 0,
              icon: CheckCircle2,
              chip: 'bg-[#ECFDF5] text-[#059669]',
            },
            {
              label: 'Open Complaints',
              value: stats.open_complaints ?? 0,
              icon: MessageSquareWarning,
              chip: 'bg-[#FFF1F2] text-[#E11D48]',
            },
          ]
        : [
            {
              label: 'Buildings',
              value: stats.total_buildings ?? 0,
              icon: Building2,
              chip: 'bg-[#F0FDFA] text-[#147A6E]',
            },
            {
              label: 'Total Units',
              value: stats.total_units ?? 0,
              icon: DoorOpen,
              chip: 'bg-[#F0FDFA] text-[#147A6E]',
            },
            {
              label: 'Active Tenants',
              value: stats.active_tenants ?? 0,
              icon: Users,
              chip: 'bg-[#F0F9FF] text-[#0284C7]',
            },
            {
              label: 'Open Work Orders',
              value: stats.open_maintenance ?? 0,
              icon: Wrench,
              chip: 'bg-[#FFFBEB] text-[#D97706]',
            },
          ];

  const shortcutLinks =
    roleVariant === 'OWNER'
      ? [
          { to: '/buildings', label: 'Buildings', icon: Building2, color: 'text-[#147A6E]' },
          { to: '/tenants', label: 'Tenants', icon: Users, color: 'text-[#0284C7]' },
          { to: '/staff', label: 'Staff & Roles', icon: ShieldCheck, color: 'text-[#0284C7]' },
          { to: '/settings/license', label: 'License & Join Code', icon: BadgeCheck, color: 'text-[#7C3AED]' },
        ]
      : roleVariant === 'MAINTENANCE_STAFF'
        ? [
            { to: '/operations/maintenance', label: 'Maintenance', icon: Wrench, color: 'text-[#D97706]' },
            { to: '/operations/complaints', label: 'Complaints', icon: MessageSquareWarning, color: 'text-[#E11D48]' },
            { to: '/operations/notices', label: 'Notices', icon: FileText, color: 'text-[#D97706]' },
          ]
        : [
            { to: '/buildings', label: 'Buildings', icon: Building2, color: 'text-[#147A6E]' },
            { to: '/tenants', label: 'Tenants', icon: Users, color: 'text-[#0284C7]' },
            { to: '/billing/invoices', label: 'Invoices', icon: FileText, color: 'text-[#059669]' },
            { to: '/operations/maintenance', label: 'Maintenance', icon: Wrench, color: 'text-[#D97706]' },
          ];

  return (
    <div className="max-w-5xl mx-auto space-y-5">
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

      <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Identity Column */}
          <div className="lg:col-span-4 space-y-5 lg:border-r lg:border-[#EEF2F6] lg:pr-8">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleMeta.cls}`}
              >
                {roleMeta.label}
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#475569]">
                {formattedId}
              </span>
            </div>

            <div className="space-y-3">
              <div className="relative w-fit">
                {showPhoto ? (
                  <img
                    src={getDocumentUrl(activePhoto)}
                    alt={displayName}
                    onError={() => setPhotoError(true)}
                    className="h-24 w-24 rounded-2xl object-cover border border-[#EEF2F6] shadow-sm"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-[#122D2D] to-[#147A6E] text-white text-2xl font-bold flex items-center justify-center shadow-sm">
                    {getInitials(displayName)}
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
                  title="Change profile photo"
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
                  : activePhoto
                    ? 'Change photo'
                    : 'Upload photo'}
              </button>

              <div>
                <h1 className="text-[22px] font-bold text-[#0F172A] leading-tight">
                  {displayName}
                </h1>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  {profile?.workspace_name || 'HomeBase Workspace'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-[12.5px] text-[#475569] pt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="h-4 w-4 text-[#0284C7] shrink-0" />
                <span className="truncate font-medium text-[#0F172A]">
                  {profile?.email || user?.email || '—'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#059669] shrink-0" />
                <span className="font-mono">{profile?.phone || 'Not added'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-[#7C3AED] shrink-0" />
                <span>
                  Joined: {profile?.created_at ? formatDate(profile.created_at) : '—'}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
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
                    <Pencil className="h-4 w-4" /> Edit Profile
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPasswordOpen(true)}
                className="w-full h-10 rounded-xl border-[#E2E8F0] text-[#334155] hover:bg-[#F8FAFB] text-[13px] font-semibold gap-2"
              >
                <KeyRound className="h-4 w-4 text-[#D97706]" /> Change Password
              </Button>
            </div>
          </div>

          {/* Right Column: Role Metrics, Scope & Activity */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* 4 Role-Specific KPI Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpiTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.label}
                    className="rounded-xl bg-[#F4F7FA] border border-[#EEF2F6] p-4 flex flex-col gap-2"
                  >
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center ${tile.chip}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-[20px] font-bold text-[#0F172A] tabular-nums leading-tight">
                        {tile.value}
                      </div>
                      <div className="text-[11px] font-medium text-[#475569] mt-0.5">
                        {tile.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Inline Edit Profile Form */}
            {editing && (
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-[#EEF2F6] bg-[#F4F7FA]/70 p-5 space-y-4"
              >
                <div>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">Edit Profile Details</h2>
                  <p className="text-[11.5px] text-[#475569]">
                    Your role, login email, and workspace assignment are managed by administrators.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="sp_name" className="text-xs font-semibold">
                      Full Name *
                    </Label>
                    <Input
                      id="sp_name"
                      required
                      minLength={2}
                      maxLength={100}
                      className="bg-white"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="sp_phone" className="text-xs font-semibold">
                      Mobile Phone (01XXXXXXXXX)
                    </Label>
                    <Input
                      id="sp_phone"
                      className="bg-white font-mono"
                      placeholder="01712345678"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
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
                    className="rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            )}

            {/* Workspace & Access Scope */}
            <div className="rounded-xl border border-[#EEF2F6] bg-[#F8FAFB] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
                  Workspace &amp; Access Scope
                </h2>
                {roleVariant === 'OWNER' && (
                  <Link
                    to="/settings/license"
                    className="text-[12px] font-semibold text-[#147A6E] hover:underline"
                  >
                    Manage License
                  </Link>
                )}
              </div>

              {roleVariant === 'OWNER' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="rounded-xl bg-white border border-[#E5EAEB] p-3.5">
                    <span className="text-[11px] font-medium text-[#475569] block">
                      Workspace Name
                    </span>
                    <span className="font-bold text-[#0F172A] mt-0.5 block">
                      {profile?.workspace_name || '—'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E5EAEB] p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-medium text-[#475569] block">
                        Workspace Join Code
                      </span>
                      <span className="font-mono font-bold text-[#147A6E] tracking-wider mt-0.5 block">
                        {profile?.join_code || '—'}
                      </span>
                    </div>
                    {profile?.join_code && (
                      <button
                        type="button"
                        onClick={handleCopyJoinCode}
                        className="h-8 px-2.5 rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] hover:bg-[#E6F4F2] text-[#147A6E] inline-flex items-center gap-1 text-[11.5px] font-semibold transition-colors"
                      >
                        {copiedJoin ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ) : permissions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {permissions.map((code) => {
                    const meta = PERMISSION_META[code] || {
                      label: formatHumanLabel(code.replace('.', ' ')),
                      cls: 'bg-white text-[#334155] border-[#E5EAEB]',
                    };
                    return (
                      <span
                        key={code}
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${meta.cls}`}
                      >
                        {meta.label}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12.5px] text-[#475569]">
                  No specific module permissions assigned yet. Contact your workspace owner.
                </p>
              )}
            </div>

            {/* Recent Activity Timeline */}
            <div className="space-y-3">
              <h2 className="text-[14.5px] font-bold text-[#0F172A] flex items-center gap-2">
                <History className="h-4 w-4 text-[#7C3AED]" />
                Recent Activity
              </h2>
              {recentActivity.length === 0 ? (
                <div className="rounded-xl bg-[#F4F7FA] p-6 text-center text-[12.5px] text-[#475569]">
                  No recent actions recorded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {recentActivity.map((log) => {
                    const entityCode = formatActivityEntityId(log.entity, log.entity_id);
                    return (
                      <div
                        key={log.id}
                        className="rounded-xl bg-[#F4F7FA] px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="mt-1.5 h-2 w-2 rounded-full bg-[#147A6E] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                              {formatHumanLabel(log.action)}
                              {entityCode ? (
                                <span className="ml-1.5 font-mono text-[11px] font-semibold text-[#147A6E]">
                                  {entityCode}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-[#475569]">
                              {formatHumanLabel(log.entity || 'workspace')}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-[#475569] whitespace-nowrap shrink-0">
                          {formatDate(log.created_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Shortcuts */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EEF2F6]">
              {shortcutLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#147A6E]/40 hover:bg-[#F8FAFB] text-[12.5px] font-medium text-[#334155] transition-colors"
                  >
                    <Icon className={`h-3.5 w-3.5 ${item.color}`} /> {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordModal open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
