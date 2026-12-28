import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  User,
  ShieldCheck,
  Phone,
  Loader2,
  Lock,
} from 'lucide-react';

export default function TenantProfilePage() {
  const { user, refreshUser } = useAuth();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
      const res = await api.get('/portal/onboarding-status');
      const data = res.data || null;
      setRecord(data);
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
    } catch (err) {
      console.error('Failed to load profile:', err);
      toast.error('Could not load resident profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.phone.trim()) {
      toast.error('Phone number is required');
      return;
    }
    try {
      setSaving(true);
      await api.patch('/portal/profile', {
        phone: form.phone.trim(),
        occupation: form.occupation.trim(),
        permanent_address: form.permanent_address.trim(),
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: form.emergency_contact_phone.trim(),
        emergency_contact_relation: form.emergency_contact_relation.trim(),
      });
      toast.success('Profile contact details updated');
      await refreshUser();
      await fetchProfile();
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-16 rounded-[10px]" />
        <Skeleton className="h-64 rounded-[10px]" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-[#E6F4F2] text-[#0F766E] font-bold flex items-center justify-center text-base border border-[#147A6E]/20 shrink-0">
            {(record?.full_name || user?.name || 'R').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {record?.id && (
                <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] border border-[#147A6E]/20">
                  {formatEntityId('tenant', record.id)}
                </span>
              )}
              <h1 className="text-[18px] font-bold text-[#0F172A]">
                {record?.full_name || user?.name || 'Resident Profile'}
              </h1>
            </div>
            <p className="text-[12px] text-[#64748B]">
              {record?.email || user?.email}
            </p>
          </div>
        </div>

        <StatusBadge
          status={record?.nid_verified ? 'ACTIVE' : 'PENDING'}
          label={record?.nid_verified ? 'NID Verified' : 'Pending Verification'}
        />
      </div>

      {/* Read-Only Verified Identity */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
          <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#147A6E]" /> Verified Identity &amp; Residency
          </h3>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#64748B]">
            <Lock className="h-3 w-3" /> Managed by admin
          </span>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#64748B] block">
              Full Legal Name
            </span>
            <span className="font-medium text-[#0F172A] mt-0.5 block">
              {record?.full_name || user?.name || '—'}
            </span>
          </div>
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#64748B] block">
              National ID (NID)
            </span>
            <span className="font-mono font-medium text-[#0F172A] mt-0.5 block">
              {record?.nid_number || '—'}
            </span>
          </div>
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#64748B] block">
              Account Email
            </span>
            <span className="text-[#0F172A] mt-0.5 block">{user?.email || '—'}</span>
          </div>
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#64748B] block">
              Property &amp; Unit
            </span>
            <span className="text-[#0F172A] mt-0.5 block">
              {record?.building_name
                ? `${record.building_name}${record.unit_no ? ` · Unit ${record.unit_no}` : ''}`
                : 'Assigned upon move-in'}
            </span>
          </div>
        </div>
      </div>

      {/* Safe Editable Contact & Emergency Info */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
          <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
            <Phone className="h-4 w-4 text-[#147A6E]" /> Contact &amp; Emergency Details
          </h3>
          <p className="text-[11px] text-[#64748B] mt-0.5">
            Updating these fields keeps your verified residency and active lease unchanged.
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="tp_phone" className="text-[12px] font-semibold text-[#0F172A]">
                Mobile Phone *
              </Label>
              <Input
                id="tp_phone"
                required
                className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp_occ" className="text-[12px] font-semibold text-[#0F172A]">
                Occupation / Workplace
              </Label>
              <Input
                id="tp_occ"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                placeholder="e.g. Software Engineer"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tp_addr" className="text-[12px] font-semibold text-[#0F172A]">
              Permanent Address
            </Label>
            <Textarea
              id="tp_addr"
              rows={2}
              className="border-[#D4DCDF] focus:border-[#147A6E]"
              value={form.permanent_address}
              onChange={(e) => setForm({ ...form, permanent_address: e.target.value })}
            />
          </div>

          <div className="pt-2 border-t border-[#E5EAEB] space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.7px] text-[#64748B]">
              EMERGENCY CONTACT
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="tp_ec_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Contact Name
                </Label>
                <Input
                  id="tp_ec_name"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={form.emergency_contact_name}
                  onChange={(e) =>
                    setForm({ ...form, emergency_contact_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp_ec_phone" className="text-[12px] font-semibold text-[#0F172A]">
                  Phone
                </Label>
                <Input
                  id="tp_ec_phone"
                  className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                  value={form.emergency_contact_phone}
                  onChange={(e) =>
                    setForm({ ...form, emergency_contact_phone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp_ec_rel" className="text-[12px] font-semibold text-[#0F172A]">
                  Relationship
                </Label>
                <Input
                  id="tp_ec_rel"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={form.emergency_contact_relation}
                  onChange={(e) =>
                    setForm({ ...form, emergency_contact_relation: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E5EAEB] bg-[#F8FAFB] flex justify-end">
          <Button
            type="submit"
            disabled={saving}
            className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Contact Details
          </Button>
        </div>
      </form>
    </div>
  );
}
