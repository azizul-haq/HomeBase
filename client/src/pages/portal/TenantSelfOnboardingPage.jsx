import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Home,
  User,
  Phone,
  FileText,
  Loader2,
  Edit3,
  ArrowRight,
  Send,
  HelpCircle,
  UploadCloud,
  Upload,
  Camera,
  ExternalLink,
  Trash2,
  Image as ImageIcon,
  FileCheck,
  KeyRound,
} from 'lucide-react';
import { formatDate, formatMoney } from '@/lib/utils';
import { toast } from 'sonner';

const getDocumentUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (apiBase) {
    const origin = apiBase.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
};

export default function TenantSelfOnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Status data from backend
  const [tenantRecord, setTenantRecord] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Safe profile update state for already-verified tenants
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    phone: '',
    occupation: '',
    permanent_address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Family',
  });

  // Available buildings & units (scoped strictly by Workspace Join Code)
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [verifiedWorkspace, setVerifiedWorkspace] = useState(null);
  const [verifyingJoinCode, setVerifyingJoinCode] = useState(false);
  const [joinCodeError, setJoinCodeError] = useState('');
  const [buildings, setBuildings] = useState([]);
  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(false);

  // File upload states
  const nidInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const [uploadingNid, setUploadingNid] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [nidFileName, setNidFileName] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    father_name: '',
    occupation: '',
    permanent_address: '',
    nid_number: '',
    nid_image_url: '',
    photo_url: '',
    building_id: '',
    unit_id: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Family',
  });

  const verifyJoinCode = async (rawCode, preserveBuildingId = null) => {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      setJoinCodeError('Please enter the Workspace Join Code provided by your landlord.');
      setVerifiedWorkspace(null);
      setBuildings([]);
      setUnits([]);
      return false;
    }

    setVerifyingJoinCode(true);
    setJoinCodeError('');
    try {
      const res = await api.get('/portal/available-buildings', {
        params: { join_code: code },
      });
      const wsBuildings = res.data?.buildings || [];
      const wsJoinCode = res.data?.join_code || code;
      const wsName = res.data?.workspace_name || 'Verified Property Workspace';

      setJoinCodeInput(wsJoinCode);
      setVerifiedWorkspace({ workspace_name: wsName, join_code: wsJoinCode });
      setBuildings(wsBuildings);

      try {
        sessionStorage.setItem('homebase_join_code', wsJoinCode);
      } catch (_) {
        // ignore storage errors
      }

      const targetBuildingId = preserveBuildingId ? String(preserveBuildingId) : '';
      const stillMatches =
        targetBuildingId && wsBuildings.some((b) => String(b.id) === targetBuildingId);

      if (stillMatches) {
        setFormData((prev) => ({ ...prev, building_id: targetBuildingId }));
        loadUnits(targetBuildingId);
      } else {
        setFormData((prev) => ({ ...prev, building_id: '', unit_id: '' }));
        setUnits([]);
      }
      return true;
    } catch (err) {
      setVerifiedWorkspace(null);
      setBuildings([]);
      setUnits([]);
      setFormData((prev) => ({ ...prev, building_id: '', unit_id: '' }));
      setJoinCodeError(
        err.message ||
          'No property found for that Join Code. Please double-check the code from your landlord.'
      );
      return false;
    } finally {
      setVerifyingJoinCode(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const statusRes = await api.get('/portal/onboarding-status');

      const record = statusRes.data || null;
      setTenantRecord(record);

      let initialCode = (searchParams.get('join') || '').trim().toUpperCase();
      if (!initialCode) {
        try {
          initialCode = (sessionStorage.getItem('homebase_join_code') || '').trim().toUpperCase();
        } catch (_) {
          initialCode = '';
        }
      }
      if (!initialCode && record?.applied_join_code) {
        initialCode = String(record.applied_join_code).trim().toUpperCase();
      }

      if (record) {
        setFormData({
          full_name: record.full_name || user?.name || '',
          phone: record.phone || user?.phone || '',
          father_name: record.father_name || '',
          occupation: record.occupation || '',
          permanent_address: record.permanent_address || '',
          nid_number: record.nid_number || '',
          nid_image_url: record.nid_image_url || '',
          photo_url: record.photo_url || '',
          building_id: record.applied_building_id ? String(record.applied_building_id) : '',
          unit_id: record.applied_unit_id ? String(record.applied_unit_id) : '',
          emergency_contact_name: record.emergency_contact_name || '',
          emergency_contact_phone: record.emergency_contact_phone || '',
          emergency_contact_relation: record.emergency_contact_relation || 'Family',
        });

        setProfileForm({
          phone: record.phone || user?.phone || '',
          occupation: record.occupation || '',
          permanent_address: record.permanent_address || '',
          emergency_contact_name: record.emergency_contact_name || '',
          emergency_contact_phone: record.emergency_contact_phone || '',
          emergency_contact_relation: record.emergency_contact_relation || 'Family',
        });

        // Only open full onboarding editor for non-verified / non-active records with no draft yet
        const alreadyVerified = record.status === 'ACTIVE' || Boolean(record.nid_verified);
        if (!alreadyVerified && !record.nid_number && !record.applied_building_id) {
          setIsEditing(true);
        } else if (alreadyVerified) {
          setIsEditing(false);
        }

        if (!alreadyVerified && initialCode) {
          setJoinCodeInput(initialCode);
          await verifyJoinCode(initialCode, record.applied_building_id);
        }
      } else {
        // Pre-fill with user info from signup
        setFormData((prev) => ({
          ...prev,
          full_name: user?.name || '',
          phone: user?.phone || '',
        }));
        setIsEditing(true);

        if (initialCode) {
          setJoinCodeInput(initialCode);
          await verifyJoinCode(initialCode);
        }
      }
    } catch (err) {
      console.error('Failed to load onboarding data:', err);
      setIsEditing(true);
    } finally {
      setLoading(false);
    }
  };

  const loadUnits = async (buildingId) => {
    if (!buildingId) {
      setUnits([]);
      return;
    }
    try {
      setLoadingUnits(true);
      const res = await api.get(`/portal/available-units?building_id=${buildingId}`);
      setUnits(res.data || []);
    } catch (err) {
      console.error('Failed to load units:', err);
    } finally {
      setLoadingUnits(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleBuildingChange = (bId) => {
    setFormData((prev) => ({ ...prev, building_id: bId, unit_id: '' }));
    loadUnits(bId);
  };

  const handleFileUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so re-selecting same file triggers onChange
    e.target.value = '';

    // File size check: 2MB limit
    if (file.size > 2 * 1024 * 1024) {
      setError(`File "${file.name}" exceeds the 2MB size limit. Please upload a smaller file.`);
      return;
    }

    const allowedMimeTypes = type === 'nid'
      ? ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
      : ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedMimeTypes.includes(file.type)) {
      setError(
        type === 'nid'
          ? 'Invalid document format. Allowed types: JPG, PNG, WEBP, and PDF only.'
          : 'Invalid photo format. Allowed types: JPG, PNG, and WEBP only.'
      );
      return;
    }

    const uploadPayload = new FormData();
    uploadPayload.append('file', file);

    if (type === 'nid') {
      setUploadingNid(true);
      setNidFileName(file.name);
    } else {
      setUploadingPhoto(true);
      setPhotoFileName(file.name);
    }
    setError('');

    try {
      const res = await api.post(`/portal/upload?type=${type}`, uploadPayload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const uploadedUrl = res.data?.url || res.data;
      if (type === 'nid') {
        setFormData((prev) => ({ ...prev, nid_image_url: uploadedUrl }));
      } else {
        setFormData((prev) => ({ ...prev, photo_url: uploadedUrl }));
      }
    } catch (err) {
      console.error(`Upload error for ${type}:`, err);
      setError(err.message || `Failed to upload ${type === 'nid' ? 'document' : 'photo'}. Please try again.`);
    } finally {
      if (type === 'nid') {
        setUploadingNid(false);
      } else {
        setUploadingPhoto(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!formData.full_name.trim()) {
      setError('Please provide your full legal name');
      return;
    }
    if (!formData.phone.trim()) {
      setError('Please provide your contact phone number');
      return;
    }
    if (!formData.nid_number.trim()) {
      setError('National ID (NID) or Passport number is required for resident verification');
      return;
    }
    if (!formData.building_id) {
      setError('Please select the property building you are applying for');
      return;
    }
    if (!formData.nid_image_url) {
      setError('Verification document upload is strictly mandatory. Please upload your National ID card or Passport file.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/portal/submit-onboarding', formData);
      try {
        sessionStorage.removeItem('homebase_join_code');
      } catch (_) {
        // ignore storage errors
      }
      setSuccessMsg('Your tenant verification application has been submitted successfully!');
      setIsEditing(false);
      await refreshUser();
      await fetchData();
    } catch (err) {
      setError(err.message || 'Failed to submit onboarding application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.phone.trim()) {
      toast.error('Contact phone number is required');
      return;
    }
    try {
      setSavingProfile(true);
      await api.patch('/portal/profile', {
        phone: profileForm.phone.trim(),
        occupation: profileForm.occupation.trim(),
        permanent_address: profileForm.permanent_address.trim(),
        emergency_contact_name: profileForm.emergency_contact_name.trim(),
        emergency_contact_phone: profileForm.emergency_contact_phone.trim(),
        emergency_contact_relation: profileForm.emergency_contact_relation.trim(),
      });
      toast.success('Contact and emergency details updated');
      await refreshUser();
      await fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to update contact details');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const isVerifiedTenant = tenantRecord?.status === 'ACTIVE' || Boolean(tenantRecord?.nid_verified);
  const isApproved = isVerifiedTenant;
  const isPending = tenantRecord?.status === 'PENDING' && !isEditing && !isVerifiedTenant;
  const isRejected = tenantRecord?.status === 'REJECTED' && !isEditing && !isVerifiedTenant;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-emerald-600" />
            Resident Onboarding & Verification
          </h1>
          <p className="text-muted-foreground text-sm">
            {isVerifiedTenant
              ? 'View your verified residency status and safely update contact or emergency details.'
              : 'Submit your personal credentials and property details for landlord / property manager approval.'}
          </p>
        </div>

        {tenantRecord && !isEditing && !isVerifiedTenant && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
            className="gap-1.5 self-start sm:self-auto"
          >
            <Edit3 className="h-4 w-4" /> Edit Application
          </Button>
        )}
      </div>

      {/* State Banner 1: APPROVED */}
      {isApproved && (
        <>
          <Card className="border-emerald-500/30 bg-emerald-500/10">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-emerald-600 text-white">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg text-emerald-700 dark:text-emerald-400">
                    Verification Approved & Active!
                  </CardTitle>
                  <CardDescription className="text-emerald-800/80 dark:text-emerald-300/80">
                    Your tenant profile has been officially verified by property management.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">
                You now have full access to view lease details, pay monthly invoices, report maintenance issues, and communicate with building administration. Identity fields (NID, full name, and unit assignment) are locked — use the form below to update your contact or emergency details safely.
              </p>
              <Button asChild className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link to="/portal/dashboard">
                  Enter Resident Portal <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" /> Update Contact & Emergency Details
              </CardTitle>
              <CardDescription className="text-xs">
                Changes here do not affect your verified status, NID, or active lease assignment.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleProfileSave}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof_phone">Contact Phone *</Label>
                    <Input
                      id="prof_phone"
                      required
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="01712345678"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof_occ">Occupation / Workplace</Label>
                    <Input
                      id="prof_occ"
                      value={profileForm.occupation}
                      onChange={(e) => setProfileForm({ ...profileForm, occupation: e.target.value })}
                      placeholder="e.g. Software Engineer"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof_addr">Permanent Address</Label>
                  <Textarea
                    id="prof_addr"
                    rows={2}
                    value={profileForm.permanent_address}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, permanent_address: e.target.value })
                    }
                    placeholder="Permanent home address"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof_ec_name">Emergency Contact Name</Label>
                    <Input
                      id="prof_ec_name"
                      value={profileForm.emergency_contact_name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, emergency_contact_name: e.target.value })
                      }
                      placeholder="Contact person name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof_ec_phone">Emergency Contact Phone</Label>
                    <Input
                      id="prof_ec_phone"
                      value={profileForm.emergency_contact_phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, emergency_contact_phone: e.target.value })
                      }
                      placeholder="017xxxxxxxx"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof_ec_rel">Relationship</Label>
                    <Input
                      id="prof_ec_rel"
                      value={profileForm.emergency_contact_relation}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          emergency_contact_relation: e.target.value,
                        })
                      }
                      placeholder="Spouse / Parent / Sibling"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-4 flex justify-end">
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Contact Details
                </Button>
              </CardFooter>
            </form>
          </Card>
        </>
      )}

      {/* State Banner 2: REJECTED */}
      {isRejected && (
        <Card className="border-destructive/40 bg-destructive/10">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-destructive text-destructive-foreground">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg text-destructive">Verification Needs Revision</CardTitle>
                <CardDescription className="text-destructive/80">
                  Property management has requested updates on your application.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {tenantRecord.rejection_reason && (
              <div className="p-3 rounded-lg bg-card border border-destructive/30 text-sm">
                <span className="font-semibold text-foreground">Management Note: </span>
                <span className="text-muted-foreground">{tenantRecord.rejection_reason}</span>
              </div>
            )}
            <Button
              onClick={() => setIsEditing(true)}
              className="gap-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Edit3 className="h-4 w-4" /> Update & Resubmit Details
            </Button>
          </CardContent>
        </Card>
      )}

      {/* State Banner 3: PENDING REVIEW */}
      {isPending && (
        <Card className="border-amber-500/30 bg-amber-500/10">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-amber-500 text-white">
                <Clock className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg text-amber-700 dark:text-amber-400">
                    Application Under Review
                  </CardTitle>
                  <Badge variant="outline" className="border-amber-500/40 text-amber-700 bg-amber-500/10">
                    Pending Manager Approval
                  </Badge>
                </div>
                <CardDescription className="text-amber-800/80 dark:text-amber-300/80">
                  Your details have been submitted. An administrator is validating your records.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              Once verified by your building administrator, your resident portal will automatically unlock all features including invoice payments and service requests.
            </p>

            {/* Read-Only Summary of Submitted Data */}
            <div className="rounded-xl border bg-card/80 p-4 space-y-3">
              <h4 className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                Submitted Application Summary
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Full Name:</span>
                  <span className="font-medium text-foreground">{tenantRecord.full_name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Phone:</span>
                  <span className="font-medium text-foreground">{tenantRecord.phone}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">National ID (NID):</span>
                  <span className="font-mono font-medium text-foreground">{tenantRecord.nid_number}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Father's Name:</span>
                  <span className="font-medium text-foreground">{tenantRecord.father_name || 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Applied Building:</span>
                  <span className="font-medium text-foreground">
                    {tenantRecord.applied_building_name || 'Building ' + tenantRecord.applied_building_id}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Applied Unit:</span>
                  <span className="font-medium text-foreground">
                    {tenantRecord.applied_unit_no ? `Unit ${tenantRecord.applied_unit_no}` : 'Any Available'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Occupation:</span>
                  <span className="font-medium text-foreground">{tenantRecord.occupation || 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Emergency Contact:</span>
                  <span className="font-medium text-foreground">
                    {tenantRecord.emergency_contact_name
                      ? `${tenantRecord.emergency_contact_name} (${tenantRecord.emergency_contact_relation || 'Family'})`
                      : 'None provided'}
                  </span>
                </div>

                {/* Attached Documents in Summary */}
                <div className="sm:col-span-2 pt-2 border-t flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-muted-foreground block text-xs mb-1">Attached Verification Document:</span>
                    {tenantRecord.nid_image_url ? (
                      <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/5">
                        <a href={getDocumentUrl(tenantRecord.nid_image_url)} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" /> View Uploaded NID Document
                        </a>
                      </Button>
                    ) : (
                      <Badge variant="outline" className="border-amber-500/40 text-amber-600 bg-amber-500/5 text-xs">
                        No Document Attached
                      </Badge>
                    )}
                  </div>

                  {tenantRecord.photo_url && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground block text-xs">Photo:</span>
                      <img
                        src={getDocumentUrl(tenantRecord.photo_url)}
                        alt="Resident"
                        className="h-8 w-8 rounded-full object-cover border"
                      />
                      <Button asChild variant="ghost" size="sm" className="h-8 text-xs gap-1 px-2">
                        <a href={getDocumentUrl(tenantRecord.photo_url)} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3" /> View Photo
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Editing / Submission Form */}
      {isEditing && !isVerifiedTenant && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/15 text-destructive border border-destructive/20 text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Section 1: Personal Credentials */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4 text-primary" /> 1. Resident Identity & Background
              </CardTitle>
              <CardDescription className="text-xs">
                Your legal identity information required for Bangladesh residential rental regulations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full Legal Name *</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="e.g. Tanvir Ahmed"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Contact Phone *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="01712345678"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="nid_number">National ID (NID) / Smart Card *</Label>
                  <Input
                    id="nid_number"
                    value={formData.nid_number}
                    onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
                    placeholder="10, 13, or 17 digit NID number"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="father_name">Father's / Guardian's Name</Label>
                  <Input
                    id="father_name"
                    value={formData.father_name}
                    onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                    placeholder="e.g. Nurul Islam"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="occupation">Occupation / Workplace</Label>
                  <Input
                    id="occupation"
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    placeholder="e.g. Software Engineer, Tech Corp"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="permanent_address">Permanent Address</Label>
                  <Input
                    id="permanent_address"
                    value={formData.permanent_address}
                    onChange={(e) => setFormData({ ...formData, permanent_address: e.target.value })}
                    placeholder="e.g. Vill, Post, Thana, District"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Property & Apartment Selection */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" /> 2. Property & Apartment Unit Selection
              </CardTitle>
              <CardDescription className="text-xs">
                Select the building and apartment unit you wish to rent or move into.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Workspace Join Code Verification Box */}
              <div className="rounded-xl border border-[#147A6E]/25 bg-[#F8FAFB] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label
                    htmlFor="workspace_join_code"
                    className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#147A6E]" />
                    Workspace Join Code *
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setJoinCodeInput('HB-AZIZUL');
                      verifyJoinCode('HB-AZIZUL');
                    }}
                    className="text-[11px] font-medium text-[#0F766E] hover:underline"
                  >
                    Demo Join Code: <span className="font-mono font-bold">HB-AZIZUL</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="workspace_join_code"
                    value={joinCodeInput}
                    onChange={(e) => {
                      setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''));
                      setJoinCodeError('');
                    }}
                    placeholder="e.g. HB-AZIZUL"
                    maxLength={20}
                    className="font-mono uppercase tracking-wider bg-white"
                  />
                  <Button
                    type="button"
                    onClick={() => verifyJoinCode(joinCodeInput)}
                    disabled={verifyingJoinCode || !joinCodeInput.trim()}
                    className="bg-[#147A6E] hover:bg-[#0F5E55] text-white shrink-0"
                  >
                    {verifyingJoinCode ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Verify Code'
                    )}
                  </Button>
                </div>

                {joinCodeError && (
                  <p className="text-[11.5px] font-medium text-destructive flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {joinCodeError}
                  </p>
                )}

                {verifiedWorkspace && (
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 text-[11.5px] text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    Applying to:{' '}
                    <span className="font-bold">{verifiedWorkspace.workspace_name}</span>{' '}
                    <span className="font-mono text-[10.5px] opacity-80">
                      ({verifiedWorkspace.join_code})
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="building">Select Building / Property *</Label>
                  <Select
                    value={formData.building_id || undefined}
                    onValueChange={handleBuildingChange}
                    disabled={!verifiedWorkspace || buildings.length === 0}
                  >
                    <SelectTrigger id="building">
                      <SelectValue
                        placeholder={
                          !verifiedWorkspace
                            ? 'Verify your Workspace Join Code first...'
                            : buildings.length === 0
                            ? 'No active buildings listed yet'
                            : 'Choose a building...'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {buildings.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name} &bull; {b.address || 'Dhaka'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="unit">Select Desired Unit</Label>
                  <Select
                    value={formData.unit_id || undefined}
                    onValueChange={(val) => setFormData({ ...formData, unit_id: val })}
                    disabled={!formData.building_id || loadingUnits}
                  >
                    <SelectTrigger id="unit">
                      <SelectValue
                        placeholder={
                          loadingUnits
                            ? 'Loading available units...'
                            : units.length === 0
                            ? 'No vacant units listed (Landlord will assign)'
                            : 'Choose an available unit...'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          Unit {u.unit_no} &bull; Rent: {formatMoney(u.base_rent)} &bull; {u.bedrooms || 1} Bed
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="pt-2 border-t">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Emergency Contact Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="em_name">Contact Name</Label>
                    <Input
                      id="em_name"
                      value={formData.emergency_contact_name}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                      placeholder="e.g. Sayeeda Begum"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="em_relation">Relation</Label>
                    <Input
                      id="em_relation"
                      value={formData.emergency_contact_relation}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_relation: e.target.value })}
                      placeholder="e.g. Mother, Spouse"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="em_phone">Contact Phone</Label>
                    <Input
                      id="em_phone"
                      value={formData.emergency_contact_phone}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                      placeholder="018XXXXXXXX"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Verification Documents (Direct File/Photo Upload) */}
          <Card className={!formData.nid_image_url ? 'border-primary/40' : ''}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileCheck className="h-4 w-4 text-primary" /> 3. Verification Documents & Photo
                </CardTitle>
                <Badge variant="destructive" className="text-[11px] font-semibold">
                  Required *
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Upload clear files or photos for resident identity validation. Verification document is mandatory and cannot be skipped.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. National ID (NID) / Passport Document (MANDATORY) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      National ID / Passport Document <span className="text-destructive">*</span>
                    </Label>
                    {formData.nid_image_url ? (
                      <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10 text-[10px] gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Uploaded
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-destructive font-medium">Mandatory</span>
                    )}
                  </div>

                  {/* Hidden Input */}
                  <input
                    ref={nidInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'nid')}
                  />

                  {!formData.nid_image_url ? (
                    <div
                      onClick={() => !uploadingNid && nidInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                        uploadingNid
                          ? 'bg-muted/40 border-muted-foreground/30 pointer-events-none'
                          : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
                      }`}
                    >
                      {uploadingNid ? (
                        <div className="space-y-2 py-3">
                          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                          <p className="text-xs font-medium text-foreground">Uploading NID document...</p>
                          <p className="text-[11px] text-muted-foreground">Uploading {nidFileName || 'file'} to secure cloud storage</p>
                        </div>
                      ) : (
                        <div className="space-y-2 py-1">
                          <div className="p-3 bg-primary/10 rounded-full w-fit mx-auto text-primary">
                            <UploadCloud className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-foreground">
                              Click or drag & drop NID / Passport
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              JPG, PNG, WEBP, or PDF &bull; Max 2MB
                            </p>
                          </div>
                          <Button type="button" variant="outline" size="sm" className="mt-2 text-xs h-8 gap-1.5">
                            <Upload className="h-3.5 w-3.5" /> Select File
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1 rounded-full bg-emerald-600 text-white">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 truncate max-w-[200px]">
                            {nidFileName || 'NID Document Attached'}
                          </p>
                        </div>
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 bg-emerald-500/10 text-[10px]">
                          Attached
                        </Badge>
                      </div>

                      {/* Visual Preview */}
                      <div className="rounded-lg overflow-hidden border bg-background flex items-center justify-center p-2 min-h-[110px]">
                        {formData.nid_image_url.toLowerCase().endsWith('.pdf') ? (
                          <div className="flex flex-col items-center gap-1.5 py-4 text-center">
                            <FileText className="h-10 w-10 text-red-500" />
                            <span className="text-xs font-medium text-foreground">PDF Document Attached</span>
                          </div>
                        ) : (
                          <img
                            src={getDocumentUrl(formData.nid_image_url)}
                            alt="NID Document Preview"
                            className="max-h-32 max-w-full object-contain rounded"
                          />
                        )}
                      </div>

                      {/* Action Row */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-500/20">
                        <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                          <a href={getDocumentUrl(formData.nid_image_url)} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" /> View File
                          </a>
                        </Button>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs gap-1"
                            onClick={() => nidInputRef.current?.click()}
                          >
                            <Upload className="h-3 w-3" /> Replace
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-destructive hover:bg-destructive/10 px-2"
                            onClick={() => {
                              setFormData((p) => ({ ...p, nid_image_url: '' }));
                              setNidFileName('');
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Resident Photo (Passport Style) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                      <Camera className="h-3.5 w-3.5 text-primary" />
                      Resident Photo <span className="text-muted-foreground font-normal">(Passport Style)</span>
                    </Label>
                    {formData.photo_url && (
                      <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10 text-[10px] gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Uploaded
                      </Badge>
                    )}
                  </div>

                  {/* Hidden Input */}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'photo')}
                  />

                  {!formData.photo_url ? (
                    <div
                      onClick={() => !uploadingPhoto && photoInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                        uploadingPhoto
                          ? 'bg-muted/40 border-muted-foreground/30 pointer-events-none'
                          : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
                      }`}
                    >
                      {uploadingPhoto ? (
                        <div className="space-y-2 py-3">
                          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                          <p className="text-xs font-medium text-foreground">Uploading resident photo...</p>
                          <p className="text-[11px] text-muted-foreground">Uploading {photoFileName || 'photo'} to secure cloud storage</p>
                        </div>
                      ) : (
                        <div className="space-y-2 py-1">
                          <div className="p-3 bg-muted rounded-full w-fit mx-auto text-muted-foreground">
                            <Camera className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-foreground">
                              Click or choose passport / portrait photo
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              JPG, PNG, WEBP &bull; Max 2MB
                            </p>
                          </div>
                          <Button type="button" variant="outline" size="sm" className="mt-2 text-xs h-8 gap-1.5">
                            <Upload className="h-3.5 w-3.5" /> Select Photo
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1 rounded-full bg-emerald-600 text-white">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 truncate max-w-[200px]">
                            {photoFileName || 'Resident Photo Attached'}
                          </p>
                        </div>
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 bg-emerald-500/10 text-[10px]">
                          Attached
                        </Badge>
                      </div>

                      {/* Visual Preview */}
                      <div className="rounded-lg overflow-hidden border bg-background flex items-center justify-center p-2 min-h-[110px]">
                        <img
                          src={getDocumentUrl(formData.photo_url)}
                          alt="Resident Photo Preview"
                          className="h-24 w-24 rounded-full object-cover border-2 border-emerald-500/40 shadow-sm"
                        />
                      </div>

                      {/* Action Row */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-500/20">
                        <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                          <a href={getDocumentUrl(formData.photo_url)} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" /> View Photo
                          </a>
                        </Button>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs gap-1"
                            onClick={() => photoInputRef.current?.click()}
                          >
                            <Upload className="h-3 w-3" /> Replace
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-destructive hover:bg-destructive/10 px-2"
                            onClick={() => {
                              setFormData((p) => ({ ...p, photo_url: '' }));
                              setPhotoFileName('');
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between pt-4 border-t">
              {tenantRecord && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white ml-auto"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Submit Application for Verification
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}
    </div>
  );
}
