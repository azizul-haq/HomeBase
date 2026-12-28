import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatMoney } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import TenantInviteModal from '@/components/tenants/TenantInviteModal';
import TenantVerificationModal from '@/components/tenants/TenantVerificationModal';
import {
  Users,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  FileText,
  Upload,
  Phone,
  Mail,
  Briefcase,
  MapPin,
  Home,
  Plus,
  Trash2,
  Loader2,
  ExternalLink,
  Clock,
  Building2,
} from 'lucide-react';

export default function TenantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteTenant = user?.role === 'OWNER' || hasPermission('tenant.manage');

  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  // Tenant Deletion State
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [familyToRemove, setFamilyToRemove] = useState(null);
  const [removingFamily, setRemovingFamily] = useState(false);

  const handleDeleteTenant = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tenants/${id}`);
      toast.success('Tenant record deleted');
      navigate('/tenants');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete tenant');
    } finally {
      setDeleting(false);
    }
  };

  // Verification dialog
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Add family modal
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [familyForm, setFamilyForm] = useState({ name: '', relation: 'Spouse', age: '', phone: '' });
  const [savingFamily, setSavingFamily] = useState(false);

  // Upload modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadType, setUploadType] = useState('nid');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchTenant = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/tenants/${id}`);
      setTenant(res.data);
    } catch (err) {
      console.error('Failed to load tenant:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenant();
  }, [id]);

  const handleToggleVerification = async () => {
    setVerifying(true);
    try {
      await api.patch(`/tenants/${id}/nid-verify`, {
        verified: !tenant.nid_verified,
      });
      setVerifyDialogOpen(false);
      toast.success('Verification status updated');
      fetchTenant();
    } catch (err) {
      toast.error(err.message || 'Failed to update verification');
    } finally {
      setVerifying(false);
    }
  };

  const handleAddFamily = async (e) => {
    e.preventDefault();
    setSavingFamily(true);
    try {
      await api.post(`/tenants/${id}/family`, familyForm);
      setFamilyModalOpen(false);
      setFamilyForm({ name: '', relation: 'Spouse', age: '', phone: '' });
      toast.success('Family member added');
      fetchTenant();
    } catch (err) {
      toast.error(err.message || 'Failed to add family member');
    } finally {
      setSavingFamily(false);
    }
  };

  const handleRemoveFamily = (familyId) => {
    setFamilyToRemove(familyId);
  };

  const confirmRemoveFamily = async () => {
    if (!familyToRemove) return;
    setRemovingFamily(true);
    try {
      await api.delete(`/tenants/${id}/family/${familyToRemove}`);
      toast.success('Family member removed');
      setFamilyToRemove(null);
      fetchTenant();
    } catch (err) {
      toast.error(err.message || 'Failed to remove member');
    } finally {
      setRemovingFamily(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    try {
      const data = new FormData();
      data.append('file', selectedFile);
      await api.post(`/tenants/${id}/upload?type=${uploadType}`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadModalOpen(false);
      setSelectedFile(null);
      toast.success('Document uploaded successfully');
      fetchTenant();
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-bold">Tenant not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/tenants">
            <ArrowLeft className="h-4 w-4" /> Back to Tenants
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/tenants">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            {tenant.photo_url ? (
              <img
                src={tenant.photo_url}
                alt={tenant.full_name}
                className="w-12 h-12 rounded-full object-cover border"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-lg">
                {tenant.full_name.charAt(0)}
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{tenant.full_name}</h2>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant={tenant.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-[10px]">
                  {tenant.status}
                </Badge>
                <span>&bull; Registered {formatDate(tenant.created_at)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!tenant.user_id ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInviteModalOpen(true)}
              className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5"
            >
              <Mail className="h-4 w-4" /> {tenant.invite_token ? 'Resend Portal Invite' : 'Invite to Portal'}
            </Button>
          ) : (
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10 gap-1 py-1 px-2.5">
              <CheckCircle2 className="h-3.5 w-3.5" /> Portal Active
            </Badge>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setUploadType('photo');
              setUploadModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Upload className="h-4 w-4" /> Change Photo
          </Button>
          {!tenant.active_agreement_id && (
            <Button asChild size="sm" className="gap-1.5">
              <Link to={`/move-in?tenant_id=${tenant.id}`}>
                <Home className="h-4 w-4" /> Assign Lease (Move-In)
              </Link>
            </Button>
          )}

          {canDeleteTenant && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteAlertOpen(true)}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Delete Tenant
            </Button>
          )}
        </div>
      </div>

      {/* Tenant Self-Onboarding Verification Banner */}
      {tenant.status === 'PENDING' && (
        <Card className="border-amber-500/40 bg-amber-500/10">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="h-6 w-6 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <h4 className="font-semibold text-sm text-amber-800 dark:text-amber-300">
                  Tenant Application Submitted by Resident &bull; Pending Validation
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  The resident submitted their self-onboarding details (NID, identity, and property choice) for your review.
                </p>
              </div>
            </div>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-xs self-start sm:self-auto shrink-0"
              onClick={() => setVerificationModalOpen(true)}
            >
              <ShieldCheck className="h-4 w-4" /> Review & Validate Application
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Manual NID Verification Banner (BR-T2) */}
      <Card
        className={`border-l-4 ${
          tenant.nid_verified
            ? 'border-l-emerald-500 bg-emerald-500/5'
            : 'border-l-amber-500 bg-amber-500/5'
        }`}
      >
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            {tenant.nid_verified ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <h4 className="font-semibold text-sm">
                {tenant.nid_verified
                  ? 'National Identity (NID) Verified'
                  : 'NID Document Pending Verification'}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tenant.nid_verified ? (
                  <>
                    Approved by <strong>{tenant.verified_by_name || 'Administrator'}</strong> on{' '}
                    {formatDate(tenant.nid_verified_at)}.
                  </>
                ) : (
                  'Review the tenant uploaded NID scan before approving manual verification.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {tenant.nid_image_url ? (
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <a href={tenant.nid_image_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" /> View NID Scan
                </a>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setUploadType('nid');
                  setUploadModalOpen(true);
                }}
                className="gap-1.5"
              >
                <Upload className="h-4 w-4" /> Upload NID
              </Button>
            )}

            <Button
              variant={tenant.nid_verified ? 'secondary' : 'default'}
              size="sm"
              onClick={() => setVerifyDialogOpen(true)}
              className="gap-1.5"
            >
              <ShieldCheck className="h-4 w-4" />
              {tenant.nid_verified ? 'Revoke Verification' : 'Verify NID Now'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid: Details + Occupancy */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Left 2 Cols: Profile & Family */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Tenant Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">Phone Number</span>
                  <span className="font-mono flex items-center gap-1.5 mt-0.5">
                    <Phone className="h-3.5 w-3.5 text-primary" /> {tenant.phone}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Email Address</span>
                  <span className="flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    {tenant.email || 'None provided'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">National ID (NID)</span>
                  <span className="font-mono mt-0.5 block">{tenant.nid_number || 'None'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Occupation</span>
                  <span className="flex items-center gap-1.5 mt-0.5">
                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                    {tenant.occupation || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Father's Name</span>
                  <span className="mt-0.5 block">{tenant.father_name || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Permanent Home Address</span>
                  <span className="flex items-center gap-1.5 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    {tenant.permanent_address || '—'}
                  </span>
                </div>
                {tenant.emergency_contact_name && (
                  <div>
                    <span className="text-xs text-muted-foreground block">Emergency Contact</span>
                    <span className="flex items-center gap-1.5 mt-0.5 font-medium">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      {tenant.emergency_contact_name} ({tenant.emergency_contact_relation || 'Family'}) &bull; {tenant.emergency_contact_phone || '—'}
                    </span>
                  </div>
                )}
                {tenant.building_name && !tenant.active_agreement_id && (
                  <div>
                    <span className="text-xs text-muted-foreground block">Applied Property & Unit</span>
                    <span className="flex items-center gap-1.5 mt-0.5 font-medium text-amber-600">
                      <Building2 className="h-3.5 w-3.5" />
                      {tenant.building_name} {tenant.unit_no ? `(Unit ${tenant.unit_no})` : ''}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-xs text-muted-foreground block">Resident Portal Status</span>
                  <div className="flex items-center gap-2 mt-1">
                    {tenant.user_id ? (
                      <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10 gap-1 text-[11px]">
                        <CheckCircle2 className="h-3 w-3" /> Account Active
                      </Badge>
                    ) : tenant.invite_status === 'PENDING' ? (
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 gap-1 text-[11px]">
                          <Mail className="h-3 w-3" /> Invite Sent
                        </Badge>
                        <button
                          type="button"
                          onClick={() => setInviteModalOpen(true)}
                          className="text-xs text-primary hover:underline font-medium cursor-pointer"
                        >
                          View Link
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setInviteModalOpen(true)}
                        className="text-xs text-primary hover:underline font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Mail className="h-3 w-3" /> Generate Invite Link
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Family Members Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Family Members & Dependents</CardTitle>
                <CardDescription>Emergency contacts and relatives living in the apartment.</CardDescription>
              </div>
              <Button onClick={() => setFamilyModalOpen(true)} size="sm" variant="outline" className="gap-1.5">
                <Plus className="h-4 w-4" /> Add Member
              </Button>
            </CardHeader>
            <CardContent>
              {tenant.family_members?.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-3 text-center">
                  No family members recorded for this tenant.
                </p>
              ) : (
                <div className="divide-y border rounded-lg">
                  {tenant.family_members.map((m) => (
                    <div key={m.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-foreground text-sm">{m.name}</p>
                        <p className="text-muted-foreground">
                          {m.relation} &bull; {m.age ? `${m.age} yrs` : 'Age not recorded'}{' '}
                          {m.phone && `&bull; Phone: ${m.phone}`}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveFamily(m.id)}
                        className="text-destructive h-8 w-8"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Col: Active Lease Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Home className="h-5 w-5 text-primary" /> Active Lease Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {tenant.unit_no ? (
                <div className="space-y-3">
                  <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                    <span className="text-xs text-muted-foreground block">Assigned Apartment</span>
                    <p className="font-bold text-lg text-primary">Unit {tenant.unit_no}</p>
                    <p className="text-xs text-muted-foreground">{tenant.building_name}</p>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Monthly Rent</span>
                      <span className="font-bold">{formatMoney(tenant.monthly_rent)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Agreement Start</span>
                      <span>{formatDate(tenant.lease_start)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Agreement End</span>
                      <span>{formatDate(tenant.lease_end)}</span>
                    </div>
                  </div>

                  <Button asChild variant="outline" className="w-full text-xs" size="sm">
                    <Link to={`/agreements/${tenant.active_agreement_id}`}>
                      View Lease Agreement
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <Home className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="font-medium text-xs">No Active Lease</p>
                  <p className="text-[11px] text-muted-foreground mb-3">
                    This tenant is not currently assigned to any occupied unit.
                  </p>
                  <Button asChild size="sm" className="w-full text-xs">
                    <Link to={`/move-in?tenant_id=${tenant.id}`}>
                      Start Move-In
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Verify NID Confirmation Dialog */}
      <AlertDialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tenant.nid_verified ? 'Revoke NID Verification?' : 'Verify Tenant NID?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tenant.nid_verified
                ? `This will remove the verified badge from ${tenant.full_name}'s profile.`
                : `You are approving that you have inspected the government National ID for ${tenant.full_name} (${tenant.nid_number || 'NID'}). This action will be recorded with your staff signature and timestamp.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleToggleVerification} disabled={verifying}>
              {verifying && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Confirm {tenant.nid_verified ? 'Revocation' : 'Approval'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Family Member Dialog */}
      <Dialog open={familyModalOpen} onOpenChange={setFamilyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Family Member</DialogTitle>
            <DialogDescription>
              Add a relative or dependent who lives with {tenant.full_name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddFamily} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="fam_name">Full Name</Label>
              <Input
                id="fam_name"
                value={familyForm.name}
                onChange={(e) => setFamilyForm({ ...familyForm, name: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fam_rel">Relationship</Label>
                <Input
                  id="fam_rel"
                  placeholder="Spouse / Child / Parent"
                  value={familyForm.relation}
                  onChange={(e) => setFamilyForm({ ...familyForm, relation: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam_age">Age</Label>
                <Input
                  id="fam_age"
                  type="number"
                  min="0"
                  max="120"
                  value={familyForm.age}
                  onChange={(e) => setFamilyForm({ ...familyForm, age: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fam_phone">Contact Phone (Optional)</Label>
              <Input
                id="fam_phone"
                value={familyForm.phone}
                onChange={(e) => setFamilyForm({ ...familyForm, phone: e.target.value })}
              />
            </div>

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setFamilyModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingFamily} className="gap-2">
                {savingFamily && <Loader2 className="h-4 w-4 animate-spin" />}
                Add Member
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Document / Photo Modal */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload {uploadType === 'photo' ? 'Profile Photo' : 'NID Document'}</DialogTitle>
            <DialogDescription>
              Select a JPG, PNG, or PDF file (max 2MB) to store securely in Supabase Cloud Storage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadDoc} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="doc_file">Select File</Label>
              <Input
                id="doc_file"
                type="file"
                accept={uploadType === 'photo' ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,application/pdf'}
                onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                required
              />
            </div>

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading || !selectedFile} className="gap-2">
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                Upload to Supabase
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <TenantInviteModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        tenant={tenant}
        onInviteSuccess={fetchTenant}
      />

      <TenantVerificationModal
        open={verificationModalOpen}
        onOpenChange={setVerificationModalOpen}
        tenant={tenant}
        onSuccess={fetchTenant}
      />

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tenant Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">{tenant.full_name}</span>?
              If this tenant has existing tenancy or invoice records, their profile will be archived safely. If no history exists, the record will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTenant}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Tenant'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!familyToRemove}
        onOpenChange={(open) => !open && setFamilyToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Family Member?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this family member from the tenant dossier?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removingFamily}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveFamily}
              disabled={removingFamily}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {removingFamily ? 'Removing...' : 'Remove Member'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
