import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
import {
  formatDate,
  formatMoney,
  formatPaymentMethod,
  formatEntityId,
  getDocumentUrl,
} from '@/lib/utils';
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
  Pencil,
  Receipt,
  CreditCard,
  Download,
  History,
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

  // Ledger state
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Tenant Deletion State
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [familyToRemove, setFamilyToRemove] = useState(null);
  const [removingFamily, setRemovingFamily] = useState(false);

  // Edit profile modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    father_name: '',
    occupation: '',
    nid_number: '',
    permanent_address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: '',
  });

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

  const fetchLedger = async () => {
    setLoadingLedger(true);
    try {
      const [invRes, payRes] = await Promise.allSettled([
        api.get(`/invoices?tenant_id=${id}&limit=25`),
        api.get(`/payments?tenant_id=${id}&limit=25`),
      ]);
      if (invRes.status === 'fulfilled') {
        setInvoices(invRes.value?.data || []);
      }
      if (payRes.status === 'fulfilled') {
        setPayments(payRes.value?.data || []);
      }
    } finally {
      setLoadingLedger(false);
    }
  };

  useEffect(() => {
    fetchTenant();
    fetchLedger();
  }, [id]);

  const ledgerSummary = useMemo(() => {
    const billed = invoices
      .filter((i) => i.status !== 'CANCELLED')
      .reduce((s, i) => s + Number(i.total || 0), 0);
    const paid = invoices
      .filter((i) => i.status !== 'CANCELLED')
      .reduce((s, i) => s + Number(i.paid_amount || 0), 0);
    const due = Math.max(0, billed - paid);
    return { billed, paid, due };
  }, [invoices]);

  const openEditModal = () => {
    if (!tenant) return;
    setEditForm({
      full_name: tenant.full_name || '',
      phone: tenant.phone || '',
      email: tenant.email || '',
      father_name: tenant.father_name || '',
      occupation: tenant.occupation || '',
      nid_number: tenant.nid_number || '',
      permanent_address: tenant.permanent_address || '',
      emergency_contact_name: tenant.emergency_contact_name || '',
      emergency_contact_phone: tenant.emergency_contact_phone || '',
      emergency_contact_relation: tenant.emergency_contact_relation || '',
    });
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await api.put(`/tenants/${id}`, {
        full_name: editForm.full_name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim(),
        father_name: editForm.father_name.trim(),
        occupation: editForm.occupation.trim(),
        nid_number: editForm.nid_number.trim(),
        permanent_address: editForm.permanent_address.trim(),
        emergency_contact_name: editForm.emergency_contact_name.trim(),
        emergency_contact_phone: editForm.emergency_contact_phone.trim(),
        emergency_contact_relation: editForm.emergency_contact_relation.trim(),
      });
      toast.success('Tenant profile updated');
      setEditModalOpen(false);
      fetchTenant();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update profile');
    } finally {
      setSavingEdit(false);
    }
  };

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

  const handleDownloadReceiptPdf = async (paymentId, receiptNo) => {
    let url = null;
    try {
      toast.info('Generating receipt PDF...');
      const res = await api.get(`/payments/${paymentId}/receipt/pdf`, { responseType: 'blob' });
      url = window.URL.createObjectURL(new Blob([res], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${receiptNo || `receipt-${paymentId}`}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Receipt downloaded');
    } catch (err) {
      toast.error('Could not download receipt PDF');
    } finally {
      if (url) setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64 rounded-[10px]" />
        <Skeleton className="h-24 w-full rounded-[10px]" />
        <Skeleton className="h-64 w-full rounded-[10px]" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] text-center py-12">
        <h3 className="text-[15px] font-bold text-[#0F172A]">Tenant not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2 border-[#E5EAEB]">
          <Link to="/tenants">
            <ArrowLeft className="h-4 w-4" /> Back to Tenants
          </Link>
        </Button>
      </div>
    );
  }

  const pastAgreements = Array.isArray(tenant.past_agreements) ? tenant.past_agreements : [];

  return (
    <div className="space-y-4">
      {/* Top Executive Teal Header */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0 border-[#E5EAEB] bg-white hover:bg-[#F8FAFB]"
          >
            <Link to="/tenants">
              <ArrowLeft className="h-4 w-4 text-[#334155]" />
            </Link>
          </Button>
          {tenant.photo_url ? (
            <img
              src={getDocumentUrl(tenant.photo_url)}
              alt={tenant.full_name}
              className="w-12 h-12 rounded-full object-cover border border-[#E5EAEB] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#E6F4F2] text-[#0F766E] font-bold flex items-center justify-center text-lg shrink-0 border border-[#147A6E]/20">
              {tenant.full_name?.charAt(0)?.toUpperCase() || 'T'}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] border border-[#147A6E]/20">
                {formatEntityId('tenant', tenant.id)}
              </span>
              <h2 className="text-[18px] font-bold text-[#0F172A] truncate">{tenant.full_name}</h2>
              <StatusBadge status={tenant.status} />
            </div>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11.5px] text-[#475569] mt-0.5">
              <span>Registered {formatDate(tenant.created_at)}</span>
              {tenant.unit_no && (
                <>
                  <span>·</span>
                  <span className="font-medium text-[#0F766E]">
                    {tenant.unit_id ? `${formatEntityId('unit', tenant.unit_id)} · ` : ''}Unit {tenant.unit_no} ({tenant.building_name})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile-friendly wrapping action buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {tenant.phone && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 border-[#D4DCDF] text-[#0F766E] hover:bg-[#E6F4F2]"
            >
              <a href={`tel:${tenant.phone}`}>
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={openEditModal}
            className="gap-1.5 border-[#D4DCDF] text-[#0F172A] hover:bg-[#F8FAFB]"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Profile
          </Button>

          {(tenant.active_agreement_id || invoices.length > 0) && (
            <Button
              asChild
              size="sm"
              className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              <Link to={`/billing/payments?tenant_id=${tenant.id}`}>
                <CreditCard className="h-3.5 w-3.5" /> Collect Payment
              </Link>
            </Button>
          )}

          {!tenant.user_id && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInviteModalOpen(true)}
              className="gap-1.5 border-[#147A6E]/30 text-[#0F766E] hover:bg-[#E6F4F2]"
            >
              <Mail className="h-3.5 w-3.5" /> {tenant.invite_token ? 'Resend Invite' : 'Invite to Portal'}
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setUploadType('photo');
              setUploadModalOpen(true);
            }}
            className="gap-1.5 border-[#E5EAEB] text-[#334155]"
          >
            <Upload className="h-3.5 w-3.5" /> Photo
          </Button>

          {!tenant.active_agreement_id && (
            <Button
              asChild
              size="sm"
              className="gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              <Link to={`/move-in?tenant_id=${tenant.id}`}>
                <Home className="h-3.5 w-3.5" /> Start Move-In
              </Link>
            </Button>
          )}

          {canDeleteTenant && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteAlertOpen(true)}
              className="gap-1.5 text-[#D63333] border-[#FECACA] bg-white hover:bg-[#FEF2F2] hover:text-[#D63333]"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          )}
        </div>
      </div>

      {/* Pending Self-Onboarding Banner */}
      {tenant.status === 'PENDING' && (
        <div className="rounded-[10px] border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-[13px] text-amber-900">
                Resident Application Pending Validation
              </h4>
              <p className="text-[11.5px] text-amber-800/80 mt-0.5">
                Review this applicant&apos;s submitted NID, photo, and preferred apartment unit.
              </p>
            </div>
          </div>
          <Button
            className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-xs self-start sm:self-auto shrink-0"
            onClick={() => setVerificationModalOpen(true)}
          >
            <ShieldCheck className="h-4 w-4" /> Review Application
          </Button>
        </div>
      )}

      {/* NID Verification Banner */}
      <div
        className={`rounded-[10px] border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-l-4 ${
          tenant.nid_verified
            ? 'border-[#E5EAEB] border-l-[#059669] bg-white'
            : 'border-[#E5EAEB] border-l-amber-500 bg-white'
        }`}
      >
        <div className="flex items-start gap-3">
          {tenant.nid_verified ? (
            <CheckCircle2 className="h-5 w-5 text-[#059669] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className="font-semibold text-[13px] text-[#0F172A]">
              {tenant.nid_verified
                ? 'National Identity (NID) Verified'
                : 'NID Document Pending Verification'}
            </h4>
            <p className="text-[11.5px] text-[#475569] mt-0.5">
              {tenant.nid_verified ? (
                <>
                  Approved by <strong className="text-[#0F172A]">{tenant.verified_by_name || 'Administrator'}</strong> on{' '}
                  {formatDate(tenant.nid_verified_at)}.
                </>
              ) : (
                'Review the uploaded NID scan before marking this resident as verified.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {tenant.nid_image_url ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5 border-[#E5EAEB]">
              <a href={getDocumentUrl(tenant.nid_image_url)} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> View NID Scan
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
              className="gap-1.5 border-[#E5EAEB]"
            >
              <Upload className="h-3.5 w-3.5" /> Upload NID
            </Button>
          )}

          <Button
            variant={tenant.nid_verified ? 'outline' : 'default'}
            size="sm"
            onClick={() => setVerifyDialogOpen(true)}
            className={
              tenant.nid_verified
                ? 'gap-1.5 border-[#E5EAEB] text-[#334155]'
                : 'gap-1.5 bg-[#147A6E] hover:bg-[#0F5E55] text-white'
            }
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {tenant.nid_verified ? 'Revoke Verification' : 'Verify NID'}
          </Button>
        </div>
      </div>

      {/* Main Executive Teal Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-white border border-[#E5EAEB] p-1 rounded-[10px]">
          <TabsTrigger
            value="overview"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <Users className="h-3.5 w-3.5" /> Overview &amp; Family
          </TabsTrigger>
          <TabsTrigger
            value="ledger"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <Receipt className="h-3.5 w-3.5" /> Invoices &amp; Payments ({invoices.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW & FAMILY */}
        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Left 2 Columns */}
            <div className="md:col-span-2 space-y-4">
              {/* Profile Details Card */}
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#147A6E]" /> Tenant Profile
                  </h3>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="text-[11.5px] font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Phone Number
                    </span>
                    <a
                      href={`tel:${tenant.phone}`}
                      className="font-mono font-medium text-[#0F766E] hover:underline inline-flex items-center gap-1.5 mt-0.5"
                    >
                      <Phone className="h-3.5 w-3.5" /> {tenant.phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Email Address
                    </span>
                    <span className="inline-flex items-center gap-1.5 mt-0.5 text-[#0F172A]">
                      <Mail className="h-3.5 w-3.5 text-[#475569]" />
                      {tenant.email || 'None provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      National ID (NID)
                    </span>
                    <span className="font-mono font-medium text-[#0F172A] mt-0.5 block">
                      {tenant.nid_number || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Occupation
                    </span>
                    <span className="inline-flex items-center gap-1.5 mt-0.5 text-[#0F172A]">
                      <Briefcase className="h-3.5 w-3.5 text-[#475569]" />
                      {tenant.occupation || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Father&apos;s Name
                    </span>
                    <span className="mt-0.5 block text-[#0F172A]">{tenant.father_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Permanent Address
                    </span>
                    <span className="inline-flex items-center gap-1.5 mt-0.5 text-[#0F172A]">
                      <MapPin className="h-3.5 w-3.5 text-[#475569] shrink-0" />
                      {tenant.permanent_address || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Emergency Contact
                    </span>
                    {tenant.emergency_contact_name ? (
                      <span className="font-medium text-[#0F172A] mt-0.5 block">
                        {tenant.emergency_contact_name} ({tenant.emergency_contact_relation || 'Family'}) ·{' '}
                        {tenant.emergency_contact_phone ? (
                          <a href={`tel:${tenant.emergency_contact_phone}`} className="font-mono text-[#0F766E] hover:underline">
                            {tenant.emergency_contact_phone}
                          </a>
                        ) : '—'}
                      </span>
                    ) : (
                      <span className="text-[#475569] mt-0.5 block">Not recorded</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                      Resident Portal Status
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      {tenant.user_id ? (
                        <StatusBadge status="ACTIVE" label="Portal Active" />
                      ) : tenant.invite_status === 'PENDING' ? (
                        <>
                          <StatusBadge status="PENDING" label="Invite Sent" />
                          <button
                            type="button"
                            onClick={() => setInviteModalOpen(true)}
                            className="text-xs text-[#0F766E] hover:underline font-medium"
                          >
                            View Link
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInviteModalOpen(true)}
                          className="text-xs text-[#0F766E] hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <Mail className="h-3 w-3" /> Send Invite Link
                        </button>
                      )}
                    </div>
                  </div>
                  {tenant.building_name && !tenant.active_agreement_id && (
                    <div className="sm:col-span-2">
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.5px] text-[#334155] block">
                        Applied Property &amp; Unit
                      </span>
                      <span className="inline-flex items-center gap-1.5 mt-0.5 font-medium text-amber-700">
                        <Building2 className="h-3.5 w-3.5" />
                        {tenant.building_name} {tenant.unit_no ? `(Unit ${tenant.unit_no})` : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Family Members Card */}
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#0F172A]">Family Members &amp; Dependents</h3>
                    <p className="text-[11px] text-[#475569]">Residents living alongside the primary tenant.</p>
                  </div>
                  <Button
                    onClick={() => setFamilyModalOpen(true)}
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-[#D4DCDF] text-[#0F766E] hover:bg-[#E6F4F2]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Member
                  </Button>
                </div>
                <div className="p-5">
                  {!tenant.family_members?.length ? (
                    <p className="text-xs text-[#475569] italic py-3 text-center">
                      No family members recorded for this tenant.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5EAEB] border border-[#E5EAEB] rounded-lg">
                      {tenant.family_members.map((m) => (
                        <div key={m.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-[#0F172A] text-[13px]">{m.name}</p>
                            <p className="text-[#475569]">
                              {m.relation} · {m.age ? `${m.age} yrs` : 'Age not set'}
                              {m.phone ? ` · ${m.phone}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFamilyToRemove(m.id)}
                            className="h-7 w-7 rounded-md border border-[#FECACA] bg-white hover:bg-[#FEF2F2] flex items-center justify-center text-[#D63333]"
                            title="Remove family member"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right 1 Column: Active Lease + Past Leases */}
            <div className="space-y-4">
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
                  <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#147A6E]" /> Active Lease
                  </h3>
                </div>
                <div className="p-5 space-y-4">
                  {tenant.unit_no && tenant.active_agreement_id ? (
                    <div className="space-y-3">
                      <div className="p-3.5 bg-[#E6F4F2]/60 border border-[#147A6E]/20 rounded-lg">
                        <span className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#0F766E] block">
                          {formatEntityId('agreement', tenant.active_agreement_id)}
                        </span>
                        <p className="font-bold text-[16px] text-[#0F172A] mt-0.5">
                          {tenant.unit_id ? `${formatEntityId('unit', tenant.unit_id)} · ` : ''}Unit {tenant.unit_no}
                        </p>
                        <p className="text-[11.5px] text-[#475569]">{tenant.building_name}</p>
                      </div>

                      <div className="space-y-2 text-[12px]">
                        <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                          <span className="text-[#475569]">Monthly Rent</span>
                          <span className="font-bold text-[#0F172A] tabular-nums">
                            {formatMoney(tenant.monthly_rent)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                          <span className="text-[#475569]">Lease Start</span>
                          <span className="text-[#0F172A]">{formatDate(tenant.lease_start)}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#E5EAEB]">
                          <span className="text-[#475569]">Lease End</span>
                          <span className="text-[#0F172A]">{formatDate(tenant.lease_end)}</span>
                        </div>
                      </div>

                      <Button
                        asChild
                        variant="outline"
                        className="w-full text-xs border-[#D4DCDF] text-[#0F766E] hover:bg-[#E6F4F2]"
                        size="sm"
                      >
                        <Link to={`/agreements/${tenant.active_agreement_id}`}>
                          View Lease Agreement
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-6 space-y-2">
                      <Home className="h-7 w-7 text-[#94A3B8] mx-auto" />
                      <p className="font-semibold text-[13px] text-[#0F172A]">No Active Lease</p>
                      <p className="text-[11px] text-[#475569]">
                        This tenant is not currently assigned to an occupied unit.
                      </p>
                      <Button
                        asChild
                        size="sm"
                        className="w-full text-xs bg-[#147A6E] hover:bg-[#0F5E55] text-white mt-1"
                      >
                        <Link to={`/move-in?tenant_id=${tenant.id}`}>Start Move-In</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Past Leases History */}
              {pastAgreements.length > 0 && (
                <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
                    <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                      <History className="h-4 w-4 text-[#475569]" /> Past Leases ({pastAgreements.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-[#E5EAEB]">
                    {pastAgreements.map((pa) => (
                      <Link
                        key={pa.id}
                        to={`/agreements/${pa.id}`}
                        className="block p-4 hover:bg-[#F8FAFB] transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#0F766E]">
                            {formatEntityId('agreement', pa.id)}
                          </span>
                          <StatusBadge status={pa.status} />
                        </div>
                        <p className="text-[12.5px] font-semibold text-[#0F172A]">
                          {formatEntityId('unit', pa.unit_id)} · Unit {pa.unit_no} ({pa.building_name})
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          {formatDate(pa.start_date)} → {formatDate(pa.end_date)} · {formatMoney(pa.monthly_rent)}/mo
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: INVOICES & PAYMENTS LEDGER */}
        <TabsContent value="ledger" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <KpiCard
              label="TOTAL BILLED"
              value={formatMoney(ledgerSummary.billed)}
              subtitle={`${invoices.length} invoice(s) on record`}
              icon={Receipt}
              accent="teal"
            />
            <KpiCard
              label="TOTAL PAID"
              value={formatMoney(ledgerSummary.paid)}
              subtitle={`${payments.length} receipt(s) recorded`}
              icon={CheckCircle2}
              accent="emerald"
            />
            <KpiCard
              label="OUTSTANDING DUE"
              value={formatMoney(ledgerSummary.due)}
              subtitle={ledgerSummary.due > 0 ? 'Balance awaiting payment' : 'All dues settled'}
              icon={AlertCircle}
              accent={ledgerSummary.due > 0 ? 'red' : 'blue'}
            />
          </div>

          {/* Invoices Table */}
          <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB] flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#0F172A]">Recent Invoices</h3>
              <Button
                asChild
                size="sm"
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs gap-1.5"
              >
                <Link to={`/billing/payments?tenant_id=${tenant.id}`}>
                  <CreditCard className="h-3.5 w-3.5" /> Collect Payment
                </Link>
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Invoice No</th>
                    <th className="px-5 py-2.5">Month</th>
                    <th className="px-5 py-2.5 text-right">Total</th>
                    <th className="px-5 py-2.5 text-right">Paid</th>
                    <th className="px-5 py-2.5 text-right">Due</th>
                    <th className="px-5 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAEB]">
                  {loadingLedger ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
                        Loading invoices...
                      </td>
                    </tr>
                  ) : invoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
                        No invoices generated for this tenant yet.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => {
                      const due = Math.max(0, Number(inv.total || 0) - Number(inv.paid_amount || 0));
                      return (
                        <tr key={inv.id} className="hover:bg-[#F8FAFB]">
                          <td className="px-5 py-3 font-mono font-semibold text-[#0F766E]">
                            <Link to={`/billing/invoices/${inv.id}`} className="hover:underline">
                              {inv.invoice_no}
                            </Link>
                          </td>
                          <td className="px-5 py-3 text-[#475569]">
                            {String(inv.billing_month || '').slice(0, 7)}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold tabular-nums">
                            {formatMoney(inv.total)}
                          </td>
                          <td className="px-5 py-3 text-right text-[#059669] tabular-nums">
                            {formatMoney(inv.paid_amount)}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-[#0F172A] tabular-nums">
                            {formatMoney(due)}
                          </td>
                          <td className="px-5 py-3">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Link
                              to={`/billing/invoices/${inv.id}`}
                              className="text-xs font-semibold text-[#0F766E] hover:underline"
                            >
                              View →
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Receipts Table */}
          <div className="bg-white rounded-[10px] border border-[#E5EAEB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5EAEB]">
              <h3 className="text-[14px] font-bold text-[#0F172A]">Payment History &amp; Receipts</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Receipt No</th>
                    <th className="px-5 py-2.5">Paid Date</th>
                    <th className="px-5 py-2.5">Method</th>
                    <th className="px-5 py-2.5">Invoice</th>
                    <th className="px-5 py-2.5 text-right">Amount</th>
                    <th className="px-5 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAEB]">
                  {loadingLedger ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
                        Loading payments...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
                        No payment receipts recorded for this tenant yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F8FAFB]">
                        <td className="px-5 py-3 font-mono font-semibold text-[#0F766E]">
                          {p.receipt_no}
                        </td>
                        <td className="px-5 py-3 text-[#475569] tabular-nums">
                          {formatDate(p.paid_on)}
                        </td>
                        <td className="px-5 py-3 text-[#0F172A]">
                          {formatPaymentMethod(p.method)}
                        </td>
                        <td className="px-5 py-3 font-mono text-[#475569]">{p.invoice_no}</td>
                        <td className="px-5 py-3 text-right font-bold text-[#059669] tabular-nums">
                          {formatMoney(p.amount)}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={p.is_void ? 'VOID' : 'PAID'} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadReceiptPdf(p.id, p.receipt_no)}
                            className="h-7 px-2.5 text-[11px] gap-1 border-[#E5EAEB] text-[#0F766E]"
                          >
                            <Download className="h-3 w-3" /> Receipt
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Tenant Profile Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Edit Tenant Profile
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {formatEntityId('tenant', tenant.id)} · Update contact, identity, and emergency details.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="px-6 py-4 space-y-4 max-h-[75vh] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Full Legal Name *</Label>
                <Input
                  required
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Mobile Phone *</Label>
                <Input
                  required
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Email</Label>
                <Input
                  type="email"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">National ID (NID)</Label>
                <Input
                  className="border-[#D4DCDF] focus:border-[#147A6E] font-mono"
                  value={editForm.nid_number}
                  onChange={(e) => setEditForm({ ...editForm, nid_number: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Occupation</Label>
                <Input
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={editForm.occupation}
                  onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Father&apos;s Name</Label>
                <Input
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={editForm.father_name}
                  onChange={(e) => setEditForm({ ...editForm, father_name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">Permanent Address</Label>
              <Textarea
                rows={2}
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={editForm.permanent_address}
                onChange={(e) => setEditForm({ ...editForm, permanent_address: e.target.value })}
              />
            </div>

            <div className="pt-2 border-t border-[#E5EAEB] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
                EMERGENCY CONTACT
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Contact Name</Label>
                  <Input
                    className="border-[#D4DCDF] focus:border-[#147A6E]"
                    value={editForm.emergency_contact_name}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Phone</Label>
                  <Input
                    className="border-[#D4DCDF] focus:border-[#147A6E]"
                    value={editForm.emergency_contact_phone}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Relation</Label>
                  <Input
                    className="border-[#D4DCDF] focus:border-[#147A6E]"
                    placeholder="Spouse / Parent"
                    value={editForm.emergency_contact_relation}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_relation: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={savingEdit}
                className="border-[#E5EAEB]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingEdit}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
                : `Confirm that you have checked the National ID for ${tenant.full_name} (${tenant.nid_number || 'NID'}). Your approval and timestamp will be logged.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleVerification}
              disabled={verifying}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              {verifying && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Confirm {tenant.nid_verified ? 'Revocation' : 'Approval'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Family Member Dialog */}
      <Dialog open={familyModalOpen} onOpenChange={setFamilyModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add Family Member
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Add a relative or dependent living with {tenant.full_name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddFamily} className="px-6 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fam_name" className="text-[12px] font-semibold">Full Name *</Label>
              <Input
                id="fam_name"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={familyForm.name}
                onChange={(e) => setFamilyForm({ ...familyForm, name: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fam_rel" className="text-[12px] font-semibold">Relationship *</Label>
                <Input
                  id="fam_rel"
                  placeholder="Spouse / Child / Parent"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={familyForm.relation}
                  onChange={(e) => setFamilyForm({ ...familyForm, relation: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fam_age" className="text-[12px] font-semibold">Age</Label>
                <Input
                  id="fam_age"
                  type="number"
                  min="0"
                  max="120"
                  className="border-[#D4DCDF] focus:border-[#147A6E]"
                  value={familyForm.age}
                  onChange={(e) => setFamilyForm({ ...familyForm, age: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fam_phone" className="text-[12px] font-semibold">Phone (Optional)</Label>
              <Input
                id="fam_phone"
                className="border-[#D4DCDF] focus:border-[#147A6E]"
                value={familyForm.phone}
                onChange={(e) => setFamilyForm({ ...familyForm, phone: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button type="button" variant="outline" onClick={() => setFamilyModalOpen(false)} className="border-[#E5EAEB]">
                Cancel
              </Button>
              <Button type="submit" disabled={savingFamily} className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2">
                {savingFamily && <Loader2 className="h-4 w-4 animate-spin" />}
                Add Member
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Document / Photo Modal */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Upload {uploadType === 'photo' ? 'Profile Photo' : 'NID Document'}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Select a JPG, PNG, or PDF file (max 2MB) to store securely on file.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadDoc} className="px-6 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="doc_file" className="text-[12px] font-semibold">Select File</Label>
              <Input
                id="doc_file"
                type="file"
                className="border-[#D4DCDF]"
                accept={uploadType === 'photo' ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,application/pdf'}
                onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                required
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)} className="border-[#E5EAEB]">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploading || !selectedFile}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                Upload Document
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Tenant Dialog */}
      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tenant Profile?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#0F172A]">
                {formatEntityId('tenant', tenant.id)} · {tenant.full_name}
              </span>
              ? Tenants with active leases or financial records cannot be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTenant}
              disabled={deleting}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deleting ? 'Deleting...' : 'Delete Tenant'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Family Member Dialog */}
      <AlertDialog
        open={Boolean(familyToRemove)}
        onOpenChange={(open) => !open && setFamilyToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Family Member?</AlertDialogTitle>
            <AlertDialogDescription>
              This dependent will be removed from {tenant.full_name}&apos;s household record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removingFamily}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveFamily}
              disabled={removingFamily}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {removingFamily ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Invite & Verification Modals */}
      <TenantInviteModal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
        tenant={tenant}
        onSuccess={fetchTenant}
      />
      <TenantVerificationModal
        open={verificationModalOpen}
        onOpenChange={setVerificationModalOpen}
        tenant={tenant}
        onSuccess={fetchTenant}
      />
    </div>
  );
}
