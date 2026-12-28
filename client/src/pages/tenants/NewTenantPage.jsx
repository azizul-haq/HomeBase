import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '@/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Phone,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function NewTenantPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    email: '',
    father_name: '',
    occupation: '',
    permanent_address: '',
    nid_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Family',
  });

  const [familyMembers, setFamilyMembers] = useState([]);
  const [nidFile, setNidFile] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addFamilyMemberRow = () => {
    setFamilyMembers([
      ...familyMembers,
      { name: '', relation: 'Spouse', age: '', phone: '' },
    ]);
  };

  const updateFamilyMember = (index, field, value) => {
    const updated = [...familyMembers];
    updated[index][field] = value;
    setFamilyMembers(updated);
  };

  const removeFamilyMemberRow = (index) => {
    setFamilyMembers(familyMembers.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.nid_number && ![10, 13, 17].includes(formData.nid_number.length)) {
      setError('National ID (NID) must be exactly 10, 13, or 17 numeric digits.');
      return;
    }

    if (!/^01[3-9]\d{8}$/.test(formData.phone)) {
      setError('Phone number must be a valid 11-digit Bangladesh mobile number (e.g. 01712345678).');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/tenants', {
        ...formData,
        family_members: familyMembers.filter((m) => m.name.trim() !== ''),
      });

      const tenantId = res.data.id;

      if (nidFile) {
        const nidData = new FormData();
        nidData.append('file', nidFile);
        await api.post(`/tenants/${tenantId}/upload?type=nid`, nidData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (photoFile) {
        const photoData = new FormData();
        photoData.append('file', photoFile);
        await api.post(`/tenants/${tenantId}/upload?type=photo`, photoData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate(`/tenants/${tenantId}`);
    } catch (err) {
      setError(err.message || 'Failed to register tenant');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          asChild
          variant="outline"
          size="icon"
          className="h-8 w-8 border-[#E5EAEB] bg-white hover:bg-[#F8FAFB]"
        >
          <Link to="/tenants">
            <ArrowLeft className="h-4 w-4 text-[#334155]" />
          </Link>
        </Button>
        <div>
          <h2 className="text-[18px] font-bold text-[#0F172A]">Register New Tenant</h2>
          <p className="text-[12px] text-[#64748B]">
            Record identity details, emergency contact, and household members.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] text-[12.5px] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Card 1: Personal Information */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
            <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#147A6E]" /> Personal Information
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Primary profile and permanent contact details.
            </p>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Full Legal Name *
                </Label>
                <Input
                  id="full_name"
                  placeholder="e.g. Tariqul Islam"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-[12px] font-semibold text-[#0F172A]">
                  Mobile Phone (11-digit BD) *
                </Label>
                <Input
                  id="phone"
                  placeholder="017XXXXXXXX"
                  className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-[12px] font-semibold text-[#0F172A]">
                  Email Address (Optional)
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tenant@example.com"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="occupation" className="text-[12px] font-semibold text-[#0F172A]">
                  Occupation / Workplace
                </Label>
                <Input
                  id="occupation"
                  placeholder="e.g. Banker, Engineer, Business"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={formData.occupation}
                  onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="father_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Father&apos;s Name
                </Label>
                <Input
                  id="father_name"
                  placeholder="Father's full name"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={formData.father_name}
                  onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="photo" className="text-[12px] font-semibold text-[#0F172A]">
                  Profile Photo (Optional)
                </Label>
                <Input
                  id="photo"
                  type="file"
                  className="border-[#D4DCDF]"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files[0] || null)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="permanent_address" className="text-[12px] font-semibold text-[#0F172A]">
                Permanent Home Address
              </Label>
              <Input
                id="permanent_address"
                placeholder="Village / Town, Upazila, District"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={formData.permanent_address}
                onChange={(e) => setFormData({ ...formData, permanent_address: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Emergency Contact */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
            <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#147A6E]" /> Emergency Contact
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Primary contact person to reach in case of urgent situations.
            </p>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ec_name" className="text-[12px] font-semibold text-[#0F172A]">
                Contact Name
              </Label>
              <Input
                id="ec_name"
                placeholder="e.g. Nadia Sultana"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={formData.emergency_contact_name}
                onChange={(e) =>
                  setFormData({ ...formData, emergency_contact_name: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ec_phone" className="text-[12px] font-semibold text-[#0F172A]">
                Contact Phone
              </Label>
              <Input
                id="ec_phone"
                placeholder="017XXXXXXXX"
                className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                value={formData.emergency_contact_phone}
                onChange={(e) =>
                  setFormData({ ...formData, emergency_contact_phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ec_rel" className="text-[12px] font-semibold text-[#0F172A]">
                Relationship
              </Label>
              <Input
                id="ec_rel"
                placeholder="Spouse / Parent / Sibling"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={formData.emergency_contact_relation}
                onChange={(e) =>
                  setFormData({ ...formData, emergency_contact_relation: e.target.value })
                }
              />
            </div>
          </div>
        </div>

        {/* Card 3: Identity & National ID */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
            <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#147A6E]" /> National ID (NID) &amp; Documents
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Government-issued NID number (10, 13, or 17 digits) and document scan.
            </p>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="nid_number" className="text-[12px] font-semibold text-[#0F172A]">
                National ID (NID) Number
              </Label>
              <Input
                id="nid_number"
                placeholder="10, 13, or 17 digits"
                className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                value={formData.nid_number}
                onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
              />
              <p className="text-[11px] text-[#64748B]">
                Smart NID: 10 digits · Old NID: 13 or 17 digits
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nid_file" className="text-[12px] font-semibold text-[#0F172A]">
                Upload NID Copy (JPG, PNG, or PDF, ≤ 2MB)
              </Label>
              <Input
                id="nid_file"
                type="file"
                className="border-[#D4DCDF]"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setNidFile(e.target.files[0] || null)}
              />
              <p className="text-[11px] text-[#64748B]">
                Stored securely on file for verification review
              </p>
            </div>
          </div>
        </div>

        {/* Card 4: Family Members */}
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-bold text-[#0F172A]">Family Members &amp; Dependents</h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Other household members residing in the apartment.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addFamilyMemberRow}
              className="gap-1.5 border-[#D4DCDF] text-[#0F766E] hover:bg-[#E6F4F2]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Member
            </Button>
          </div>
          <div className="p-5 space-y-3">
            {familyMembers.length === 0 ? (
              <p className="text-xs text-[#64748B] italic py-2 text-center">
                No family members added yet. Click &quot;Add Member&quot; if dependents will live in the unit.
              </p>
            ) : (
              familyMembers.map((member, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 border border-[#E5EAEB] rounded-lg bg-[#F8FAFB]"
                >
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <Input
                      placeholder="Name"
                      value={member.name}
                      onChange={(e) => updateFamilyMember(index, 'name', e.target.value)}
                      className="h-8 text-xs border-[#D4DCDF] bg-white"
                      required
                    />
                    <Input
                      placeholder="Relation (e.g. Spouse)"
                      value={member.relation}
                      onChange={(e) => updateFamilyMember(index, 'relation', e.target.value)}
                      className="h-8 text-xs border-[#D4DCDF] bg-white"
                    />
                    <Input
                      placeholder="Age"
                      type="number"
                      value={member.age}
                      onChange={(e) => updateFamilyMember(index, 'age', e.target.value)}
                      className="h-8 text-xs border-[#D4DCDF] bg-white"
                    />
                    <Input
                      placeholder="Phone (optional)"
                      value={member.phone}
                      onChange={(e) => updateFamilyMember(index, 'phone', e.target.value)}
                      className="h-8 text-xs border-[#D4DCDF] bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFamilyMemberRow(index)}
                    className="h-8 w-8 rounded-md border border-[#FECACA] bg-white hover:bg-[#FEF2F2] flex items-center justify-center text-[#D63333] shrink-0"
                    title="Remove row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex justify-end gap-2.5 pt-1">
          <Button asChild variant="outline" disabled={saving} className="border-[#E5EAEB] bg-white">
            <Link to="/tenants">Cancel</Link>
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="gap-2 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save &amp; Register Tenant
          </Button>
        </div>
      </form>
    </div>
  );
}
