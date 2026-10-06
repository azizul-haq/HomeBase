import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
} from 'lucide-react';
import { formatDate, formatMoney } from '@/lib/utils';

export default function TenantSelfOnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Status data from backend
  const [tenantRecord, setTenantRecord] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Available buildings & units
  const [buildings, setBuildings] = useState([]);
  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(false);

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

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statusRes, buildingsRes] = await Promise.all([
        api.get('/portal/onboarding-status'),
        api.get('/portal/available-buildings'),
      ]);

      const record = statusRes.data || null;
      setTenantRecord(record);
      setBuildings(buildingsRes.data || []);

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

        // Load units for building if already selected
        if (record.applied_building_id) {
          loadUnits(record.applied_building_id);
        }

        // If no submission yet (no NID and status is null or drafted), set isEditing = true
        if (!record.nid_number && !record.applied_building_id) {
          setIsEditing(true);
        }
      } else {
        // Pre-fill with user info from signup
        setFormData((prev) => ({
          ...prev,
          full_name: user?.name || '',
          phone: user?.phone || '',
        }));
        setIsEditing(true);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!formData.full_name.trim()) {
      setError('Please provide your full name');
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

    setSubmitting(true);
    try {
      await api.post('/portal/submit-onboarding', formData);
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

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const isApproved = tenantRecord?.status === 'ACTIVE' && tenantRecord?.nid_verified;
  const isPending = tenantRecord?.status === 'PENDING' && !isEditing;
  const isRejected = tenantRecord?.status === 'REJECTED' && !isEditing;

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
            Submit your personal credentials and property details for landlord / property manager approval.
          </p>
        </div>

        {tenantRecord && !isEditing && (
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
              You now have full access to view lease details, pay monthly invoices, report maintenance issues, and communicate with building administration.
            </p>
            <Button asChild className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
              <Link to="/portal/dashboard">
                Enter Resident Portal <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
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
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Editing / Submission Form */}
      {isEditing && (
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="building">Select Building / Property *</Label>
                  <Select
                    value={formData.building_id || undefined}
                    onValueChange={handleBuildingChange}
                  >
                    <SelectTrigger id="building">
                      <SelectValue placeholder="Choose a building..." />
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

          {/* Section 3: Verification Attachments */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> 3. Verification Documents (Optional)
              </CardTitle>
              <CardDescription className="text-xs">
                Provide document links or image URLs for faster verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="nid_url">NID Document Image URL</Label>
                  <Input
                    id="nid_url"
                    value={formData.nid_image_url}
                    onChange={(e) => setFormData({ ...formData, nid_image_url: e.target.value })}
                    placeholder="https://... (or provide physical copy upon visit)"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="photo_url">Passport Photo URL</Label>
                  <Input
                    id="photo_url"
                    value={formData.photo_url}
                    onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                    placeholder="https://..."
                  />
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
