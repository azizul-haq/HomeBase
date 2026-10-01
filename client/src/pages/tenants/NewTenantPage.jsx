import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  UserPlus,
  ArrowLeft,
  Users,
  ShieldCheck,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  FileText,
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

    // NID length validation
    if (formData.nid_number && ![10, 13, 17].includes(formData.nid_number.length)) {
      setError('National ID (NID) must be exactly 10, 13, or 17 numeric digits.');
      return;
    }

    // BD phone format validation
    if (!/^01[3-9]\d{8}$/.test(formData.phone)) {
      setError('Phone number must be a valid 11-digit Bangladesh mobile number (e.g. 01712345678).');
      return;
    }

    setSaving(true);
    try {
      // 1. Create tenant profile and family members in DB
      const res = await api.post('/tenants', {
        ...formData,
        family_members: familyMembers.filter((m) => m.name.trim() !== ''),
      });

      const tenantId = res.data.id;

      // 2. Upload NID document to Supabase Storage if attached
      if (nidFile) {
        const nidData = new FormData();
        nidData.append('file', nidFile);
        await api.post(`/tenants/${tenantId}/upload?type=nid`, nidData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      // 3. Upload Tenant Photo if attached
      if (photoFile) {
        const photoData = new FormData();
        photoData.append('file', photoFile);
        await api.post(`/tenants/${tenantId}/upload?type=photo`, photoData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate(`/tenants/${tenantId}`);
    } catch (err) {
      setError(err.message || 'Failed to onboard tenant');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button */}
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link to="/tenants">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Onboard New Tenant</h2>
          <p className="text-muted-foreground text-sm">
            Record tenant identification, permanent contact, and emergency family members.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-md bg-destructive/15 text-destructive border border-destructive/20 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Personal & Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Personal Information
            </CardTitle>
            <CardDescription>Primary profile and permanent communication coordinates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Legal Name *</Label>
                <Input
                  id="full_name"
                  placeholder="e.g. Tariqul Islam"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Mobile Phone Number (11-digit BD) *</Label>
                <Input
                  id="phone"
                  placeholder="017XXXXXXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tenant@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="occupation">Occupation / Workplace</Label>
                <Input
                  id="occupation"
                  placeholder="e.g. Banker, Engineer, Business"
                  value={formData.occupation}
                  onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="father_name">Father's Name</Label>
                <Input
                  id="father_name"
                  placeholder="Father's full name"
                  value={formData.father_name}
                  onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="photo">Profile Photo (Optional)</Label>
                <Input
                  id="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files[0] || null)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="permanent_address">Permanent Home Address</Label>
              <Input
                id="permanent_address"
                placeholder="Village / Town, Upazila, District"
                value={formData.permanent_address}
                onChange={(e) => setFormData({ ...formData, permanent_address: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Identity & National ID (BR-T1) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> National ID (NID) & Documents
            </CardTitle>
            <CardDescription>
              Government-issued NID number (10, 13, or 17 numeric digits) and document scan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="nid_number">National ID (NID) Number</Label>
                <Input
                  id="nid_number"
                  placeholder="10, 13, or 17 digits"
                  value={formData.nid_number}
                  onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
                />
                <p className="text-[11px] text-muted-foreground">
                  Smart NID: 10 digits &bull; Old NID: 13 or 17 digits
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nid_file">Upload NID Copy (JPG, PNG or PDF, &le; 2MB)</Label>
                <Input
                  id="nid_file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setNidFile(e.target.files[0] || null)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Saved securely in Supabase Cloud Storage
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Family Members & Dependents */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Family Members & Dependents</CardTitle>
              <CardDescription>Emergency contacts residing with the tenant.</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addFamilyMemberRow}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Member
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {familyMembers.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-2">
                No family members recorded yet. Click "Add Member" if other relatives will live in the apartment.
              </p>
            ) : (
              familyMembers.map((member, index) => (
                <div key={index} className="flex items-center gap-3 p-3 border rounded-lg bg-muted/20">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <Input
                      placeholder="Name"
                      value={member.name}
                      onChange={(e) => updateFamilyMember(index, 'name', e.target.value)}
                      className="h-8 text-xs"
                      required
                    />
                    <Input
                      placeholder="Relation (e.g. Spouse)"
                      value={member.relation}
                      onChange={(e) => updateFamilyMember(index, 'relation', e.target.value)}
                      className="h-8 text-xs"
                    />
                    <Input
                      placeholder="Age"
                      type="number"
                      value={member.age}
                      onChange={(e) => updateFamilyMember(index, 'age', e.target.value)}
                      className="h-8 text-xs"
                    />
                    <Input
                      placeholder="Phone (optional)"
                      value={member.phone}
                      onChange={(e) => updateFamilyMember(index, 'phone', e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFamilyMemberRow(index)}
                    className="text-destructive h-8 w-8 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Submit Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button asChild variant="outline" disabled={saving}>
            <Link to="/tenants">Cancel</Link>
          </Button>
          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save & Onboard Tenant
          </Button>
        </div>
      </form>
    </div>
  );
}
