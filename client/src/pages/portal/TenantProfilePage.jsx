import React, { useState, useEffect, useRef } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { DmpRegistrationPanel } from '@/components/common/DmpRegistrationForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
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
import { formatEntityId, formatDate, getDocumentUrl } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertCircle,
  Camera,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

const RELATION_OPTIONS = [
  'Spouse',
  'Son',
  'Daughter',
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Relative',
  'Other',
];

export default function TenantProfilePage() {
  const { user, refreshUser } = useAuth();
  const { isBn } = useWorkspaceLang();

  const [activeTab, setActiveTab] = useState('personal');
  const [record, setRecord] = useState(null);
  const [lease, setLease] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const photoInputRef = useRef(null);

  // Add Family Member modal state
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    relation: 'Spouse',
    age: '',
    occupation: '',
    phone: '',
    nid_number: '',
  });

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
      const [statusRes, leaseRes, familyRes] = await Promise.allSettled([
        api.get('/portal/onboarding-status'),
        api.get('/portal/lease-details'),
        api.get('/portal/family'),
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
        setLoadError(
          statusRes.reason?.message ||
            (isBn ? 'প্রোফাইলের তথ্য লোড করা যায়নি' : 'Could not load resident profile')
        );
      }

      if (leaseRes.status === 'fulfilled') {
        setLease(leaseRes.value.data?.lease || null);
      }
      if (familyRes.status === 'fulfilled') {
        const list = familyRes.value.data?.data || familyRes.value.data || [];
        setFamilyMembers(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
      setLoadError(
        err.message || (isBn ? 'প্রোফাইলের তথ্য লোড করা যায়নি' : 'Could not load resident profile')
      );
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
      toast.error(isBn ? 'ছবির সাইজ ২MB-এর কম হতে হবে' : 'Photo must be 2MB or smaller');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error(isBn ? 'শুধু JPG, PNG বা WEBP ছবি দিন' : 'Allowed photo formats: JPG, PNG, or WEBP');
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
      toast.success(isBn ? 'প্রোফাইল ছবি আপডেট হয়েছে' : 'Profile photo updated');
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || (isBn ? 'ছবি আপডেট করা যায়নি' : 'Failed to upload profile photo'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanPhone = form.phone.trim();
    const cleanEmergencyPhone = form.emergency_contact_phone.trim();

    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      toast.error(
        isBn
          ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 01712345678)'
          : 'Phone must be a valid 11-digit BD number (e.g. 01712345678)'
      );
      return;
    }
    if (cleanEmergencyPhone && !BD_PHONE_REGEX.test(cleanEmergencyPhone)) {
      toast.error(
        isBn
          ? 'জরুরি যোগাযোগের সঠিক ১১ সংখ্যার নম্বর দিন'
          : 'Emergency contact phone must be a valid 11-digit BD number'
      );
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
      toast.success(isBn ? 'প্রোফাইল তথ্য সংরক্ষণ হয়েছে' : 'Profile details saved');
      setEditModalOpen(false);
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || (isBn ? 'তথ্য সংরক্ষণ করা যায়নি' : 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddFamilyMember = async (e) => {
    e.preventDefault();
    const cleanName = memberForm.name.trim();
    const cleanPhone = memberForm.phone.trim();
    if (cleanName.length < 2) {
      toast.error(isBn ? 'সদস্যের নাম লিখুন' : 'Please enter the family member name');
      return;
    }
    if (cleanPhone && !BD_PHONE_REGEX.test(cleanPhone)) {
      toast.error(
        isBn
          ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন'
          : 'Phone must be a valid 11-digit BD number (e.g. 01712345678)'
      );
      return;
    }

    try {
      setAddingMember(true);
      const res = await api.post('/portal/family', {
        name: cleanName,
        relation: memberForm.relation.trim() || 'Family',
        age: memberForm.age !== '' ? Number(memberForm.age) : null,
        occupation: memberForm.occupation.trim(),
        phone: cleanPhone,
        nid_number: memberForm.nid_number.trim(),
      });
      const added = res.data?.data || res.data;
      if (added?.id) {
        setFamilyMembers((prev) => [...prev, added]);
      } else {
        await fetchProfile();
      }
      toast.success(isBn ? 'পরিবারের সদস্য যুক্ত হয়েছে' : 'Family member added');
      setFamilyModalOpen(false);
      setMemberForm({
        name: '',
        relation: 'Spouse',
        age: '',
        occupation: '',
        phone: '',
        nid_number: '',
      });
    } catch (err) {
      toast.error(err.message || (isBn ? 'সদস্য যুক্ত করা যায়নি' : 'Could not add family member'));
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveFamilyMember = async (id) => {
    try {
      setRemovingId(id);
      await api.delete(`/portal/family/${id}`);
      setFamilyMembers((prev) => prev.filter((m) => m.id !== id));
      toast.success(isBn ? 'সদস্য সরানো হয়েছে' : 'Family member removed');
    } catch (err) {
      toast.error(err.message || (isBn ? 'সদস্য সরানো যায়নি' : 'Could not remove family member'));
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const displayName = record?.full_name || user?.name || 'Resident';
  const activePhotoUrl = record?.photo_url || user?.photo_url || null;
  const showPhoto = Boolean(activePhotoUrl && !photoError);
  const initials = String(displayName)
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="w-full space-y-4">
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] text-rose-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchProfile}
            className="h-8 border-rose-300 bg-white text-rose-800 hover:bg-rose-100 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
          </Button>
        </div>
      )}

      {/* 1. Slim Full-Width Profile Header Card */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            {showPhoto ? (
              <img
                src={getDocumentUrl(activePhotoUrl)}
                alt={displayName}
                onError={() => setPhotoError(true)}
                className="h-14 w-14 rounded-2xl object-cover border border-[#E2E8F0]"
              />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-[#123B36] text-white text-base font-bold flex items-center justify-center">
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
              title={isBn ? 'ছবি পরিবর্তন করুন' : 'Change profile photo'}
              className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-[#123B36] hover:bg-[#194E47] text-white border-2 border-white shadow-xs flex items-center justify-center disabled:opacity-60 transition-colors"
            >
              {uploadingPhoto ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Camera className="h-3 w-3" />
              )}
            </button>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[18px] font-bold text-[#0D1828] truncate">{displayName}</h2>
              <StatusBadge
                status={record?.nid_verified ? 'ACTIVE' : 'PENDING'}
                label={
                  record?.nid_verified
                    ? isBn
                      ? 'এনআইডি যাচাইকৃত'
                      : 'NID Verified'
                    : isBn
                      ? 'যাচাই অপেক্ষমান'
                      : 'Pending'
                }
              />
            </div>
            <p className="text-[13px] text-[#687282] truncate mt-0.5">
              {user?.email || record?.email || '—'}
              {record?.id ? ` · ${formatEntityId('tenant', record.id)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPasswordOpen(true)}
            className="h-9 rounded-xl border-[#CBD5E1] bg-white text-[#0D1828] hover:bg-[#F8FAFC] gap-1.5 text-[13px] font-semibold"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#475565]" />
            {isBn ? 'পাসওয়ার্ড' : 'Change Password'}
          </Button>
          {user?.role === 'TENANT' && (
            <Button
              type="button"
              size="sm"
              onClick={() => setEditModalOpen(true)}
              className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5 text-[13px] font-semibold"
            >
              <Pencil className="h-3.5 w-3.5 text-[#5EEAD4]" />
              {isBn ? 'প্রোফাইল এডিট' : 'Edit Profile'}
            </Button>
          )}
        </div>
      </section>

      {/* 2. Clean 2-Tab Navigation */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'personal'}
            onClick={() => setActiveTab('personal')}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'personal'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'ব্যক্তিগত তথ্য' : 'Personal Info'}
            {activeTab === 'personal' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'family'}
            onClick={() => setActiveTab('family')}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'family'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'পরিবারের সদস্য' : 'Family Members'}
            {activeTab === 'family' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dmp'}
            onClick={() => setActiveTab('dmp')}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'dmp'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'DMP নিবন্ধন ফরম' : 'DMP Form'}
            {activeTab === 'dmp' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
        </div>

        {activeTab === 'family' && user?.role === 'TENANT' && (
          <div className="pb-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={() => setFamilyModalOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13px] font-semibold gap-1.5"
            >
              <Plus className="h-4 w-4 text-[#5EEAD4]" />
              {isBn ? 'সদস্য যোগ করুন' : 'Add Member'}
            </Button>
          </div>
        )}
      </div>

      {/* 3. Tab Content */}
      {activeTab === 'personal' ? (
        <div className="space-y-4">
          {/* Clean Read-Only Personal & Residency Info */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
              <h3 className="text-[15px] font-semibold text-[#0D1828]">
                {isBn ? 'ব্যক্তিগত ও আবাসন তথ্য' : 'Personal & Residency Details'}
              </h3>
            </div>
            <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'মোবাইল নম্বর' : 'Phone Number'}
                </dt>
                <dd className="text-[14px] font-medium font-mono text-[#0D1828] mt-1">
                  {record?.phone || user?.phone || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'পেশা / কর্মস্থল' : 'Occupation'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {record?.occupation || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'এনআইডি নম্বর' : 'NID Number'}
                </dt>
                <dd className="text-[14px] font-medium font-mono text-[#0D1828] mt-1">
                  {record?.nid_number || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'ফ্ল্যাট' : 'Flat'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {lease
                    ? `${isBn ? 'ফ্ল্যাট' : 'Flat'} ${lease.unit_no} · ${lease.building_name}`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'ওঠার তারিখ' : 'Move-in Date'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {lease?.start_date ? formatDate(lease.start_date) : '—'}
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'স্থায়ী ঠিকানা' : 'Permanent Address'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {record?.permanent_address || '—'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Clean Read-Only Emergency Contact */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-[#0D1828]">
                {isBn ? 'জরুরি যোগাযোগ' : 'Emergency Contact'}
              </h3>
              {user?.role === 'TENANT' && !record?.emergency_contact_name && (
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="text-[13px] font-semibold text-[#0F766E] hover:underline"
                >
                  {isBn ? '+ যোগ করুন' : '+ Add contact'}
                </button>
              )}
            </div>
            <dl className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'নাম' : 'Contact Name'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {record?.emergency_contact_name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'মোবাইল নম্বর' : 'Phone Number'}
                </dt>
                <dd className="text-[14px] font-medium font-mono text-[#0D1828] mt-1">
                  {record?.emergency_contact_phone || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'সম্পর্ক' : 'Relation'}
                </dt>
                <dd className="text-[14px] font-medium text-[#0D1828] mt-1">
                  {record?.emergency_contact_name
                    ? record?.emergency_contact_relation || 'Family'
                    : '—'}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : activeTab === 'family' ? (
        /* Tab 2: Full-Width Family Members Table */
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          {familyMembers.length === 0 ? (
            <div className="p-10 text-center space-y-2.5">
              <Users className="h-8 w-8 text-[#687282] mx-auto" />
              <h3 className="text-[15px] font-semibold text-[#0D1828]">
                {isBn ? 'কোনো পরিবারের সদস্য যুক্ত নেই' : 'No family members listed'}
              </h3>
              <p className="text-[13px] text-[#687282]">
                {isBn
                  ? 'ফ্ল্যাটে বসবাসকারী সদস্যদের নাম, সম্পর্ক ও পেশা যুক্ত করুন।'
                  : 'Add household members living in this flat along with their occupation.'}
              </p>
            </div>
          ) : (
            <>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13.5px]">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                      <th className="px-5 py-3">{isBn ? 'নাম' : 'Name'}</th>
                      <th className="px-4 py-3">{isBn ? 'সম্পর্ক' : 'Relation'}</th>
                      <th className="px-4 py-3">{isBn ? 'পেশা / কী করেন' : 'Occupation'}</th>
                      <th className="px-4 py-3">{isBn ? 'বয়স' : 'Age'}</th>
                      <th className="px-4 py-3">{isBn ? 'ফোন' : 'Phone'}</th>
                      {user?.role === 'TENANT' && (
                        <th className="px-5 py-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {familyMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 py-3 font-semibold text-[#0D1828] whitespace-nowrap">
                          {m.name}
                        </td>
                        <td className="px-4 py-3 text-[#334153] whitespace-nowrap">
                          {m.relation || '—'}
                        </td>
                        <td className="px-4 py-3 text-[#334153] whitespace-nowrap">
                          {m.occupation || <span className="text-[#687282]">—</span>}
                        </td>
                        <td className="px-4 py-3 text-[#475565] tabular-nums whitespace-nowrap">
                          {m.age ? (isBn ? `${m.age} বছর` : `${m.age} yrs`) : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12.5px] text-[#475565] whitespace-nowrap">
                          {m.phone || '—'}
                        </td>
                        {user?.role === 'TENANT' && (
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              disabled={removingId === m.id}
                              onClick={() => handleRemoveFamilyMember(m.id)}
                              title={isBn ? 'সদস্য সরান' : 'Remove member'}
                              className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-rose-50 hover:border-rose-200 inline-flex items-center justify-center text-[#687282] hover:text-rose-600 disabled:opacity-50 transition-colors"
                            >
                              {removingId === m.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sm:hidden divide-y divide-[#E2E8F0]">
                {familyMembers.map((m) => (
                  <div key={m.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[14px] font-semibold text-[#0D1828] truncate">
                        {m.name}
                      </div>
                      <div className="text-[12.5px] text-[#475565]">
                        {m.relation}
                        {m.occupation ? ` · ${m.occupation}` : ''}
                        {m.age ? ` · ${m.age} ${isBn ? 'বছর' : 'yrs'}` : ''}
                      </div>
                      {m.phone && (
                        <div className="font-mono text-[12px] text-[#687282]">{m.phone}</div>
                      )}
                    </div>
                    {user?.role === 'TENANT' && (
                      <button
                        type="button"
                        disabled={removingId === m.id}
                        onClick={() => handleRemoveFamilyMember(m.id)}
                        className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white text-[#687282] hover:text-rose-600 inline-flex items-center justify-center shrink-0"
                      >
                        {removingId === m.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        /* Tab 3: Official 17-Point DMP Tenant Registration Form */
        <DmpRegistrationPanel
          tenant={record}
          lease={lease}
          familyMembers={familyMembers}
          canEdit={user?.role === 'TENANT'}
          onSaved={fetchProfile}
        />
      )}

      {/* Edit Profile Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl border-[#E2E8F0]">
          <form onSubmit={handleSaveProfile}>
            <DialogHeader>
              <DialogTitle className="text-[16px] font-semibold text-[#0D1828]">
                {isBn ? 'প্রোফাইল তথ্য আপডেট করুন' : 'Edit Profile Details'}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#687282]">
                {isBn
                  ? 'আপনার যোগাযোগ, পেশা ও জরুরি যোগাযোগের তথ্য হালনাগাদ করুন।'
                  : 'Update your phone, occupation, address, and emergency contact.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="prof_phone">{isBn ? 'মোবাইল নম্বর *' : 'Phone Number *'}</Label>
                  <Input
                    id="prof_phone"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="01712345678"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof_occupation">
                    {isBn ? 'পেশা / কর্মস্থল' : 'Occupation'}
                  </Label>
                  <Input
                    id="prof_occupation"
                    value={form.occupation}
                    onChange={(e) => setForm((f) => ({ ...f, occupation: e.target.value }))}
                    placeholder={isBn ? 'যেমন: সফটওয়্যার ইঞ্জিনিয়ার' : 'e.g. Software Engineer'}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof_address">{isBn ? 'স্থায়ী ঠিকানা' : 'Permanent Address'}</Label>
                <Textarea
                  id="prof_address"
                  rows={2}
                  value={form.permanent_address}
                  onChange={(e) => setForm((f) => ({ ...f, permanent_address: e.target.value }))}
                  placeholder={isBn ? 'বাসা, রোড, এলাকা ও জেলা' : 'House, road, area, district'}
                />
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] space-y-3">
                <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                  {isBn ? 'জরুরি যোগাযোগ' : 'Emergency Contact'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ec_name">{isBn ? 'নাম' : 'Name'}</Label>
                    <Input
                      id="ec_name"
                      value={form.emergency_contact_name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, emergency_contact_name: e.target.value }))
                      }
                      placeholder={isBn ? 'নাম' : 'Contact name'}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ec_phone">{isBn ? 'মোবাইল' : 'Phone'}</Label>
                    <Input
                      id="ec_phone"
                      value={form.emergency_contact_phone}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, emergency_contact_phone: e.target.value }))
                      }
                      placeholder="017XXXXXXXX"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ec_relation">{isBn ? 'সম্পর্ক' : 'Relation'}</Label>
                    <Input
                      id="ec_relation"
                      value={form.emergency_contact_relation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, emergency_contact_relation: e.target.value }))
                      }
                      placeholder={isBn ? 'ভাই / বাবা' : 'Brother / Father'}
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving...'
                  : isBn
                    ? 'সংরক্ষণ করুন'
                    : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Family Member Modal */}
      <Dialog open={familyModalOpen} onOpenChange={setFamilyModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#E2E8F0]">
          <form onSubmit={handleAddFamilyMember}>
            <DialogHeader>
              <DialogTitle className="text-[16px] font-semibold text-[#0D1828]">
                {isBn ? 'পরিবারের সদস্য যোগ করুন' : 'Add Family Member'}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#687282]">
                {isBn
                  ? 'ফ্ল্যাটে বসবাসকারী সদস্যের নাম, সম্পর্ক ও পেশা লিখুন।'
                  : 'Enter details of the household member living in this flat.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-[13px]">
              <div className="space-y-1.5">
                <Label htmlFor="fm_name">{isBn ? 'পূর্ণ নাম *' : 'Full Name *'}</Label>
                <Input
                  id="fm_name"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={isBn ? 'যেমন: ফারজানা আহমেদ' : 'e.g. Farzana Ahmed'}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{isBn ? 'সম্পর্ক *' : 'Relation *'}</Label>
                  <Select
                    value={memberForm.relation}
                    onValueChange={(v) => setMemberForm((f) => ({ ...f, relation: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Relation" />
                    </SelectTrigger>
                    <SelectContent>
                      {RELATION_OPTIONS.map((rel) => (
                        <SelectItem key={rel} value={rel}>
                          {rel}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fm_age">{isBn ? 'বয়স' : 'Age'}</Label>
                  <Input
                    id="fm_age"
                    type="number"
                    min="0"
                    max="120"
                    value={memberForm.age}
                    onChange={(e) => setMemberForm((f) => ({ ...f, age: e.target.value }))}
                    placeholder="28"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fm_occupation">{isBn ? 'পেশা / কী করেন' : 'Occupation'}</Label>
                <Input
                  id="fm_occupation"
                  value={memberForm.occupation}
                  onChange={(e) => setMemberForm((f) => ({ ...f, occupation: e.target.value }))}
                  placeholder={
                    isBn
                      ? 'যেমন: শিক্ষার্থী / গৃহিণী / ব্যাংকার / ব্যবসায়ী'
                      : 'e.g. Student, Homemaker, Banker'
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="fm_phone">{isBn ? 'মোবাইল নম্বর' : 'Phone'}</Label>
                  <Input
                    id="fm_phone"
                    value={memberForm.phone}
                    onChange={(e) => setMemberForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fm_nid">{isBn ? 'এনআইডি (ঐচ্ছিক)' : 'NID (Optional)'}</Label>
                  <Input
                    id="fm_nid"
                    value={memberForm.nid_number}
                    onChange={(e) => setMemberForm((f) => ({ ...f, nid_number: e.target.value }))}
                    placeholder="NID number"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFamilyModalOpen(false)}>
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={addingMember}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
              >
                {addingMember && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {addingMember
                  ? isBn
                    ? 'যোগ হচ্ছে...'
                    : 'Adding...'
                  : isBn
                    ? 'সদস্য যোগ করুন'
                    : 'Add Member'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ChangePasswordModal open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
