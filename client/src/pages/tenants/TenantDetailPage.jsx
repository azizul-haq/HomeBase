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
import { DmpRegistrationPanel } from '@/components/common/DmpRegistrationForm';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatDate,
  formatMoney,
  formatPaymentMethod,
  formatEntityId,
  getDocumentUrl,
} from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
  MessageCircle,
  MoreHorizontal,
} from 'lucide-react';

function buildWhatsAppLink(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  let normalized = digits;
  if (digits.startsWith('01') && digits.length === 11) normalized = `88${digits}`;
  else if (digits.startsWith('1') && digits.length === 10) normalized = `880${digits}`;
  return `https://wa.me/${normalized}`;
}

export default function TenantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { isBn } = useWorkspaceLang();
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
      <div className="bg-white rounded-[10px] border border-[#E5E7EB] text-center py-12">
        <h3 className="text-[15px] font-bold text-[#0F172A]">Tenant not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2 border-[#E5E7EB]">
          <Link to="/tenants">
            <ArrowLeft className="h-4 w-4" /> Back to Tenants
          </Link>
        </Button>
      </div>
    );
  }

  const pastAgreements = Array.isArray(tenant.past_agreements) ? tenant.past_agreements : [];
  const waUrl = buildWhatsAppLink(tenant.phone);

  return (
    <div className="space-y-5">
      {/* Crisp White Profile Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-xl border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
          >
            <Link to="/tenants" aria-label={isBn ? 'ভাড়াটিয়া তালিকায় ফিরুন' : 'Back to tenants'}>
              <ArrowLeft className="h-4 w-4 text-[#475569]" />
            </Link>
          </Button>
          {tenant.photo_url ? (
            <img
              src={getDocumentUrl(tenant.photo_url)}
              alt={tenant.full_name}
              className="w-14 h-14 rounded-full object-cover border border-[#E2E8F0] shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-teal-50 text-[#0F766E] font-bold font-display flex items-center justify-center text-xl shrink-0 border border-teal-200/80">
              {tenant.full_name?.charAt(0)?.toUpperCase() || 'T'}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-md bg-[#F1F5F9] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#0F766E] border border-[#E2E8F0]">
                {formatEntityId('tenant', tenant.id)}
              </span>
              <h2 className="text-[19px] sm:text-[20px] font-bold font-display text-[#0F172A] truncate">
                {tenant.full_name}
              </h2>
              <StatusBadge
                status={tenant.status}
                label={
                  tenant.status === 'ACTIVE'
                    ? isBn
                      ? 'সচল'
                      : 'Active'
                    : tenant.status === 'PENDING'
                      ? isBn
                        ? 'অপেক্ষমাণ'
                        : 'Pending'
                      : tenant.status === 'FORMER'
                        ? isBn
                          ? 'সাবেক'
                          : 'Former'
                        : tenant.status
                }
              />
              <StatusBadge
                status={tenant.nid_verified ? 'ACTIVE' : 'PENDING'}
                label={
                  tenant.nid_verified
                    ? isBn
                      ? 'NID যাচাইকৃত'
                      : 'NID Verified'
                    : isBn
                      ? 'NID যাচাই বাকি'
                      : 'NID Pending'
                }
              />
            </div>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[12.5px] text-[#64748B] mt-1">
              <span>
                {isBn ? 'নিবন্ধন:' : 'Registered'} {formatDate(tenant.created_at)}
              </span>
              {tenant.unit_no && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-[#0F172A]">
                    {isBn ? `ফ্ল্যাট ${tenant.unit_no}` : `Flat ${tenant.unit_no}`}
                    {tenant.building_name ? ` (${tenant.building_name})` : ''}
                  </span>
                </>
              )}
              {tenant.phone && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[#334155]">{tenant.phone}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Clean Action Bar: Call + WhatsApp + Primary CTA + More Menu */}
        <div className="flex items-center flex-wrap gap-2 shrink-0">
          {tenant.phone && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 rounded-xl gap-1.5 border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <a href={`tel:${tenant.phone}`}>
                <Phone className="h-3.5 w-3.5 text-[#475569]" /> {isBn ? 'কল' : 'Call'}
              </a>
            </Button>
          )}

          {waUrl && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 rounded-xl gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
            >
              <a href={waUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </Button>
          )}

          {tenant.active_agreement_id || invoices.length > 0 ? (
            <Button
              asChild
              size="sm"
              className="h-9 rounded-xl gap-1.5 bg-[#123B36] hover:bg-[#194E47] text-white"
            >
              <Link to={`/billing/payments?tenant_id=${tenant.id}`}>
                <CreditCard className="h-3.5 w-3.5" /> {isBn ? 'ভাড়া আদায়' : 'Collect Rent'}
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              size="sm"
              className="h-9 rounded-xl gap-1.5 bg-[#123B36] hover:bg-[#194E47] text-white"
            >
              <Link to={`/move-in?tenant_id=${tenant.id}`}>
                <Home className="h-3.5 w-3.5" /> {isBn ? 'মুভ-ইন শুরু' : 'Start Move-In'}
              </Link>
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-xl border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#475569]"
                aria-label={isBn ? 'আরও অপশন' : 'More actions'}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl border-[#E2E8F0] shadow-lg">
              <DropdownMenuItem onClick={openEditModal} className="gap-2 cursor-pointer text-[13px] rounded-lg">
                <Pencil className="h-4 w-4 text-[#64748B]" /> {isBn ? 'প্রোফাইল এডিট' : 'Edit Profile'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setUploadType('photo');
                  setUploadModalOpen(true);
                }}
                className="gap-2 cursor-pointer text-[13px] rounded-lg"
              >
                <Upload className="h-4 w-4 text-[#64748B]" /> {isBn ? 'ছবি আপলোড' : 'Upload Photo'}
              </DropdownMenuItem>
              {!tenant.user_id && (
                <DropdownMenuItem
                  onClick={() => setInviteModalOpen(true)}
                  className="gap-2 cursor-pointer text-[13px] rounded-lg"
                >
                  <Mail className="h-4 w-4 text-blue-600" />{' '}
                  {tenant.invite_token
                    ? isBn
                      ? 'আমন্ত্রণ আবার পাঠান'
                      : 'Resend Portal Invite'
                    : isBn
                      ? 'পোর্টালে আমন্ত্রণ'
                      : 'Invite to Portal'}
                </DropdownMenuItem>
              )}
              {!tenant.active_agreement_id && invoices.length > 0 && (
                <DropdownMenuItem
                  onClick={() => navigate(`/move-in?tenant_id=${tenant.id}`)}
                  className="gap-2 cursor-pointer text-[13px] text-[#0F766E] font-medium rounded-lg"
                >
                  <Home className="h-4 w-4" /> {isBn ? 'নতুন মুভ-ইন' : 'Start Move-In'}
                </DropdownMenuItem>
              )}
              {canDeleteTenant && (
                <>
                  <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                  <DropdownMenuItem
                    onClick={() => setDeleteAlertOpen(true)}
                    className="gap-2 cursor-pointer text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-700 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" /> {isBn ? 'ভাড়াটিয়া ডিলিট' : 'Delete Tenant'}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Pending Self-Onboarding Banner */}
      {tenant.status === 'PENDING' && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-[13.5px] text-amber-900">
                {isBn ? 'আবেদনটি যাচাইয়ের অপেক্ষায় আছে' : 'Tenant Application Pending Review'}
              </h4>
              <p className="text-[12.5px] text-amber-800/85 mt-0.5">
                {isBn
                  ? 'আবেদনকারীর NID, ছবি এবং পছন্দের ফ্ল্যাট দেখে অনুমোদন করুন।'
                  : 'Review the submitted NID, photo, and preferred flat before approving.'}
              </p>
            </div>
          </div>
          <Button
            className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-[12.5px] h-9 rounded-xl self-start sm:self-auto shrink-0"
            onClick={() => setVerificationModalOpen(true)}
          >
            <ShieldCheck className="h-4 w-4" /> {isBn ? 'আবেদন দেখুন' : 'Review Application'}
          </Button>
        </div>
      )}

      {/* NID Verification Bar */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-l-4 ${
          tenant.nid_verified
            ? 'border-[#E2E8F0] border-l-emerald-500 bg-white'
            : 'border-[#E2E8F0] border-l-amber-500 bg-white'
        }`}
      >
        <div className="flex items-start gap-3">
          {tenant.nid_verified ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className="font-semibold text-[13.5px] text-[#0F172A]">
              {tenant.nid_verified
                ? isBn
                  ? 'জাতীয় পরিচয়পত্র (NID) যাচাইকৃত'
                  : 'National ID (NID) Verified'
                : isBn
                  ? 'NID ডকুমেন্ট যাচাই বাকি আছে'
                  : 'NID Document Pending Check'}
            </h4>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              {tenant.nid_verified ? (
                <>
                  {isBn ? 'অনুমোদনকারী:' : 'Approved by'}{' '}
                  <strong className="text-[#0F172A]">{tenant.verified_by_name || 'Admin'}</strong> ·{' '}
                  {formatDate(tenant.nid_verified_at)}
                </>
              ) : isBn ? (
                'আপলোড করা NID কপি দেখে ভাড়াটিয়াকে যাচাইকৃত হিসেবে চিহ্নিত করুন।'
              ) : (
                'Check the uploaded NID scan before marking this tenant as verified.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {tenant.nid_image_url ? (
            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl gap-1.5 border-[#E2E8F0]">
              <a href={getDocumentUrl(tenant.nid_image_url)} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> {isBn ? 'NID কপি দেখুন' : 'View NID Scan'}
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
              className="h-9 rounded-xl gap-1.5 border-[#E2E8F0]"
            >
              <Upload className="h-3.5 w-3.5" /> {isBn ? 'NID আপলোড' : 'Upload NID'}
            </Button>
          )}

          <Button
            variant={tenant.nid_verified ? 'outline' : 'default'}
            size="sm"
            onClick={() => setVerifyDialogOpen(true)}
            className={
              tenant.nid_verified
                ? 'h-9 rounded-xl gap-1.5 border-[#E2E8F0] text-[#334155]'
                : 'h-9 rounded-xl gap-1.5 bg-[#123B36] hover:bg-[#194E47] text-white'
            }
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {tenant.nid_verified
              ? isBn
                ? 'যাচাই বাতিল'
                : 'Revoke Check'
              : isBn
                ? 'NID যাচাই করুন'
                : 'Verify NID'}
          </Button>
        </div>
      </div>

      {/* Clean Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-white border border-[#E2E8F0] p-1 rounded-xl">
          <TabsTrigger
            value="overview"
            className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5"
          >
            <Users className="h-3.5 w-3.5" /> {isBn ? 'প্রোফাইল ও পরিবার' : 'Overview & Family'}
          </TabsTrigger>
          <TabsTrigger
            value="ledger"
            className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5"
          >
            <Receipt className="h-3.5 w-3.5" />{' '}
            {isBn ? `বিল ও পেমেন্ট (${invoices.length})` : `Bills & Payments (${invoices.length})`}
          </TabsTrigger>
          <TabsTrigger
            value="dmp"
            className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5"
          >
            <FileText className="h-3.5 w-3.5" />{' '}
            {isBn ? 'DMP নিবন্ধন ফরম' : 'DMP Form'}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW & FAMILY */}
        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Left 2 Columns */}
            <div className="md:col-span-2 space-y-4">
              {/* Profile Details Card */}
              <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#0F766E]" /> Tenant Profile
                  </h3>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="text-[11.5px] font-semibold text-[#0F172A] hover:underline inline-flex items-center gap-1"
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
                      className="font-mono font-medium text-[#0F172A] hover:underline inline-flex items-center gap-1.5 mt-0.5"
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
                          <a href={`tel:${tenant.emergency_contact_phone}`} className="font-mono text-[#0F172A] hover:underline">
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
                            className="text-xs text-[#0F172A] hover:underline font-medium"
                          >
                            View Link
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInviteModalOpen(true)}
                          className="text-xs text-[#0F172A] hover:underline font-medium inline-flex items-center gap-1"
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
              <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#0F172A]">Family Members &amp; Dependents</h3>
                    <p className="text-[11px] text-[#475569]">Residents living alongside the primary tenant.</p>
                  </div>
                  <Button
                    onClick={() => setFamilyModalOpen(true)}
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-[#E5E7EB] text-[#0F172A] hover:bg-[#F3F4F6]"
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
                    <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-lg">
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
              <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
                  <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#0F766E]" /> Active Lease
                  </h3>
                </div>
                <div className="p-5 space-y-4">
                  {tenant.unit_no && tenant.active_agreement_id ? (
                    <div className="space-y-3">
                      <div className="p-3.5 bg-[#F9FAFB] border border-[#0F766E]/20 rounded-lg">
                        <span className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#0F172A] block">
                          {formatEntityId('agreement', tenant.active_agreement_id)}
                        </span>
                        <p className="font-bold text-[16px] text-[#0F172A] mt-0.5">
                          {tenant.unit_id ? `${formatEntityId('unit', tenant.unit_id)} · ` : ''}Unit {tenant.unit_no}
                        </p>
                        <p className="text-[11.5px] text-[#475569]">{tenant.building_name}</p>
                      </div>

                      <div className="space-y-2 text-[12px]">
                        <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
                          <span className="text-[#475569]">Monthly Rent</span>
                          <span className="font-bold text-[#0F172A] tabular-nums">
                            {formatMoney(tenant.monthly_rent)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
                          <span className="text-[#475569]">Lease Start</span>
                          <span className="text-[#0F172A]">{formatDate(tenant.lease_start)}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
                          <span className="text-[#475569]">Lease End</span>
                          <span className="text-[#0F172A]">{formatDate(tenant.lease_end)}</span>
                        </div>
                      </div>

                      <Button
                        asChild
                        variant="outline"
                        className="w-full text-xs border-[#E5E7EB] text-[#0F172A] hover:bg-[#F3F4F6]"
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
                        className="w-full text-xs bg-[#0E2620] hover:bg-[#173B32] text-white mt-1"
                      >
                        <Link to={`/move-in?tenant_id=${tenant.id}`}>Start Move-In</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Past Leases History */}
              {pastAgreements.length > 0 && (
                <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
                    <h3 className="text-[14px] font-bold text-[#0F172A] flex items-center gap-2">
                      <History className="h-4 w-4 text-[#475569]" /> Past Leases ({pastAgreements.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-[#E5E7EB]">
                    {pastAgreements.map((pa) => (
                      <Link
                        key={pa.id}
                        to={`/agreements/${pa.id}`}
                        className="block p-4 hover:bg-[#F9FAFB] transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#0F172A]">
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
          <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#0F172A]">Recent Invoices</h3>
              <Button
                asChild
                size="sm"
                className="bg-[#0E2620] hover:bg-[#173B32] text-white text-xs gap-1.5"
              >
                <Link to={`/billing/payments?tenant_id=${tenant.id}`}>
                  <CreditCard className="h-3.5 w-3.5" /> Collect Payment
                </Link>
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Invoice No</th>
                    <th className="px-5 py-2.5">Month</th>
                    <th className="px-5 py-2.5 text-right">Total</th>
                    <th className="px-5 py-2.5 text-right">Paid</th>
                    <th className="px-5 py-2.5 text-right">Due</th>
                    <th className="px-5 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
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
                        <tr key={inv.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-3 font-mono font-semibold text-[#0F172A]">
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
                              className="text-xs font-semibold text-[#0F172A] hover:underline"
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
          <div className="bg-white rounded-[10px] border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
              <h3 className="text-[14px] font-bold text-[#0F172A]">Payment History &amp; Receipts</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    <th className="px-5 py-2.5">Receipt No</th>
                    <th className="px-5 py-2.5">Paid Date</th>
                    <th className="px-5 py-2.5">Method</th>
                    <th className="px-5 py-2.5">Invoice</th>
                    <th className="px-5 py-2.5 text-right">Amount</th>
                    <th className="px-5 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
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
                      <tr key={p.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3 font-mono font-semibold text-[#0F172A]">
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
                            className="h-7 px-2.5 text-[11px] gap-1 border-[#E5E7EB] text-[#0F172A]"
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
        <TabsContent value="dmp">
          <DmpRegistrationPanel
            tenant={tenant}
            familyMembers={tenant.family_members || []}
            canEdit={false}
          />
        </TabsContent>
      </Tabs>

      {/* Edit Tenant Profile Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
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
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Mobile Phone *</Label>
                <Input
                  required
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Email</Label>
                <Input
                  type="email"
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">National ID (NID)</Label>
                <Input
                  className="border-[#E5E7EB] focus:border-[#0E2620] font-mono"
                  value={editForm.nid_number}
                  onChange={(e) => setEditForm({ ...editForm, nid_number: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Occupation</Label>
                <Input
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={editForm.occupation}
                  onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Father&apos;s Name</Label>
                <Input
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={editForm.father_name}
                  onChange={(e) => setEditForm({ ...editForm, father_name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">Permanent Address</Label>
              <Textarea
                rows={2}
                className="border-[#E5E7EB] focus:border-[#0E2620]"
                value={editForm.permanent_address}
                onChange={(e) => setEditForm({ ...editForm, permanent_address: e.target.value })}
              />
            </div>

            <div className="pt-2 border-t border-[#E5E7EB] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
                EMERGENCY CONTACT
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Contact Name</Label>
                  <Input
                    className="border-[#E5E7EB] focus:border-[#0E2620]"
                    value={editForm.emergency_contact_name}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Phone</Label>
                  <Input
                    className="border-[#E5E7EB] focus:border-[#0E2620]"
                    value={editForm.emergency_contact_phone}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Relation</Label>
                  <Input
                    className="border-[#E5E7EB] focus:border-[#0E2620]"
                    placeholder="Spouse / Parent"
                    value={editForm.emergency_contact_relation}
                    onChange={(e) => setEditForm({ ...editForm, emergency_contact_relation: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={savingEdit}
                className="border-[#E5E7EB]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingEdit}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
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
              className="bg-[#0E2620] hover:bg-[#173B32] text-white"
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
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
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
                className="border-[#E5E7EB] focus:border-[#0E2620]"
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
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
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
                  className="border-[#E5E7EB] focus:border-[#0E2620]"
                  value={familyForm.age}
                  onChange={(e) => setFamilyForm({ ...familyForm, age: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fam_phone" className="text-[12px] font-semibold">Phone (Optional)</Label>
              <Input
                id="fam_phone"
                className="border-[#E5E7EB] focus:border-[#0E2620]"
                value={familyForm.phone}
                onChange={(e) => setFamilyForm({ ...familyForm, phone: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button type="button" variant="outline" onClick={() => setFamilyModalOpen(false)} className="border-[#E5E7EB]">
                Cancel
              </Button>
              <Button type="submit" disabled={savingFamily} className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2">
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
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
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
                className="border-[#E5E7EB]"
                accept={uploadType === 'photo' ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,application/pdf'}
                onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                required
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)} className="border-[#E5E7EB]">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploading || !selectedFile}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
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
