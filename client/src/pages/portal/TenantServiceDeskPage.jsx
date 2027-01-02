import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { formatDate, formatHumanLabel, formatEntityId, getDocumentUrl } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { toast } from 'sonner';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Image as ImageIcon,
  Loader2,
  MessageSquareWarning,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';

function getStageIndex(status) {
  const s = String(status || 'OPEN').toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 3;
  if (s === 'IN_PROGRESS') return 2;
  if (s === 'ASSIGNED') return 1;
  return 0;
}

function RepairProgressStepper({ status, isBn }) {
  const upper = String(status || 'OPEN').toUpperCase();
  if (upper === 'CANCELLED') {
    return (
      <span className="text-[12px] font-medium text-[#687282]">
        {isBn ? 'অনুরোধ বাতিল করা হয়েছে' : 'Request cancelled'}
      </span>
    );
  }
  const stages = [
    { key: 'OPEN', label: isBn ? 'জমা' : 'Open' },
    { key: 'ASSIGNED', label: isBn ? 'নির্ধারিত' : 'Assigned' },
    { key: 'IN_PROGRESS', label: isBn ? 'চলমান' : 'In Progress' },
    { key: 'RESOLVED', label: isBn ? 'সম্পন্ন' : 'Resolved' },
  ];
  const activeIdx = getStageIndex(upper);

  return (
    <div className="flex items-center gap-1.5 w-full">
      {stages.map((stage, idx) => {
        const done = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <React.Fragment key={stage.key}>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold transition-colors ${
                  done
                    ? isCurrent && upper !== 'RESOLVED' && upper !== 'CLOSED'
                      ? 'bg-[#123B36] text-white ring-2 ring-[#0F766E]/25'
                      : 'bg-[#10B981] text-white'
                    : 'bg-[#E2E8F0] text-[#475565]'
                }`}
              >
                {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
              </span>
              <span
                className={`text-[11.5px] font-medium hidden sm:inline ${
                  done ? 'text-[#0D1828]' : 'text-[#687282]'
                }`}
              >
                {stage.label}
              </span>
            </div>
            {idx < stages.length - 1 && (
              <div
                className={`h-0.5 flex-1 rounded-full min-w-[10px] ${
                  idx < activeIdx ? 'bg-[#10B981]' : 'bg-[#E2E8F0]'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function TenantServiceDeskPage() {
  const { isBn } = useWorkspaceLang();
  const outletContext = useOutletContext() || {};
  const [activeTab, setActiveTab] = useState('maintenance');
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);

  // Maintenance dialog state
  const [maintDialogOpen, setMaintDialogOpen] = useState(false);
  const [maintTitle, setMaintTitle] = useState('');
  const [maintCategory, setMaintCategory] = useState('Plumbing');
  const [maintPriority, setMaintPriority] = useState('MEDIUM');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintPhotoUrl, setMaintPhotoUrl] = useState('');
  const [maintPhotoName, setMaintPhotoName] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submittingMaint, setSubmittingMaint] = useState(false);
  const maintPhotoInputRef = useRef(null);

  // Complaint dialog state
  const [complaintDialogOpen, setComplaintDialogOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const handleCopyPhone = useCallback(
    (phone) => {
      if (!phone) return;
      navigator.clipboard?.writeText(phone).then(
        () => {
          setCopiedPhone(phone);
          toast.success(isBn ? 'ফোন নম্বর কপি হয়েছে' : 'Phone number copied');
          setTimeout(() => setCopiedPhone((prev) => (prev === phone ? null : prev)), 2000);
        },
        () => toast.error(isBn ? 'কপি করা যায়নি' : 'Could not copy phone number')
      );
    },
    [isBn]
  );

  const fetchServiceData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [mRes, cRes] = await Promise.all([
        api.get('/portal/maintenance'),
        api.get('/portal/complaints'),
      ]);
      setMaintenanceTickets(
        Array.isArray(mRes.data?.data || mRes.data) ? mRes.data?.data || mRes.data : []
      );
      setComplaints(
        Array.isArray(cRes.data?.data || cRes.data) ? cRes.data?.data || cRes.data : []
      );
    } catch (err) {
      console.error('Failed to load service desk data:', err);
      setLoadError(
        err.message ||
          (isBn ? 'সার্ভিস অনুরোধগুলো লোড করা যায়নি' : 'Could not load service requests')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceData();
  }, []);

  const handleMaintPhotoUpload = async (e) => {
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
      const res = await api.post('/portal/upload?type=maintenance', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data;
      setMaintPhotoUrl(url);
      setMaintPhotoName(file.name);
      toast.success(isBn ? 'ছবি যুক্ত হয়েছে' : 'Issue photo attached');
    } catch (err) {
      toast.error(err.message || (isBn ? 'ছবি আপলোড করা যায়নি' : 'Failed to upload issue photo'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    if (maintTitle.trim().length < 3) {
      toast.error(
        isBn
          ? 'সমস্যার সংক্ষিপ্ত শিরোনাম লিখুন (কমপক্ষে ৩ অক্ষর)'
          : 'Please enter a descriptive issue title (min 3 characters)'
      );
      return;
    }

    try {
      setSubmittingMaint(true);
      await api.post('/portal/maintenance', {
        title: maintTitle.trim(),
        category: maintCategory,
        priority: maintPriority,
        description: maintDesc.trim(),
        photo_url: maintPhotoUrl || null,
      });

      toast.success(isBn ? 'মেরামতের অনুরোধ জমা হয়েছে' : 'Repair request submitted');
      setMaintDialogOpen(false);
      setMaintTitle('');
      setMaintDesc('');
      setMaintCategory('Plumbing');
      setMaintPriority('MEDIUM');
      setMaintPhotoUrl('');
      setMaintPhotoName('');
      setActiveTab('maintenance');
      fetchServiceData();
      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      console.error('Failed to submit maintenance request:', err);
      toast.error(err.message || (isBn ? 'অনুরোধ জমা দেওয়া যায়নি' : 'Failed to submit request'));
    } finally {
      setSubmittingMaint(false);
    }
  };

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    if (complaintSubject.trim().length < 3 || complaintDesc.trim().length < 5) {
      toast.error(
        isBn
          ? 'অভিযোগের বিষয় ও বিবরণ স্পষ্টভাবে লিখুন'
          : 'Please provide a clear subject and complaint description'
      );
      return;
    }

    try {
      setSubmittingComplaint(true);
      await api.post('/portal/complaints', {
        subject: complaintSubject.trim(),
        description: complaintDesc.trim(),
      });

      toast.success(isBn ? 'অভিযোগ জমা হয়েছে' : 'Complaint submitted');
      setComplaintDialogOpen(false);
      setComplaintSubject('');
      setComplaintDesc('');
      setActiveTab('complaints');
      fetchServiceData();
      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      console.error('Failed to submit complaint:', err);
      toast.error(err.message || (isBn ? 'অভিযোগ জমা দেওয়া যায়নি' : 'Failed to submit complaint'));
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'URGENT':
      case 'EMERGENCY':
        return <StatusBadge status="EMERGENCY" label={isBn ? 'জরুরি' : 'Emergency'} />;
      case 'HIGH':
        return <StatusBadge status="HIGH" label={isBn ? 'উচ্চ' : 'High'} />;
      case 'LOW':
        return <StatusBadge status="LOW" label={isBn ? 'কম' : 'Low'} />;
      default:
        return <StatusBadge status="NORMAL" label={isBn ? 'সাধারণ' : 'Normal'} />;
    }
  };

  const ticketCounts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    const list = activeTab === 'maintenance' ? maintenanceTickets : complaints;
    list.forEach((item) => {
      const s = String(item.status || '').toUpperCase();
      if (s === 'RESOLVED' || s === 'CLOSED') resolved += 1;
      else if (s === 'IN_PROGRESS' || s === 'ASSIGNED' || s === 'REVIEWING') inProgress += 1;
      else if (s !== 'CANCELLED') open += 1;
    });
    return { open, inProgress, resolved };
  }, [activeTab, maintenanceTickets, complaints]);

  const filteredMaintenance = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return maintenanceTickets.filter((m) => {
      const s = String(m.status || '').toUpperCase();
      if (statusFilter === 'OPEN' && s !== 'OPEN') return false;
      if (statusFilter === 'IN_PROGRESS' && s !== 'IN_PROGRESS' && s !== 'ASSIGNED') return false;
      if (statusFilter === 'RESOLVED' && s !== 'RESOLVED' && s !== 'CLOSED') return false;
      if (!q) return true;
      return `${formatEntityId('maintenance', m.id)} ${m.title || ''} ${m.category || ''} ${m.description || ''} ${m.mechanic_name || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [maintenanceTickets, searchTerm, statusFilter]);

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      const s = String(c.status || '').toUpperCase();
      if (statusFilter === 'OPEN' && s !== 'OPEN') return false;
      if (statusFilter === 'IN_PROGRESS' && s !== 'IN_PROGRESS' && s !== 'REVIEWING') return false;
      if (statusFilter === 'RESOLVED' && s !== 'RESOLVED') return false;
      if (!q) return true;
      return `${formatEntityId('complaint', c.id)} ${c.subject || ''} ${c.description || ''} ${c.response || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [complaints, searchTerm, statusFilter]);

  return (
    <div className="space-y-4">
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
            onClick={fetchServiceData}
            className="h-8 border-rose-300 bg-white text-rose-800 hover:bg-rose-100 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
          </Button>
        </div>
      )}

      {/* 1. 3 Summary KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <KpiCard
            label={isBn ? 'নতুন অনুরোধ' : 'OPEN'}
            value={ticketCounts.open}
            subtitle={isBn ? 'প্রক্রিয়া শুরু বাকি' : 'Awaiting action'}
            icon={AlertCircle}
            accent={ticketCounts.open > 0 ? 'amber' : 'slate'}
            onClick={() => setStatusFilter(statusFilter === 'OPEN' ? 'ALL' : 'OPEN')}
          />
          <KpiCard
            label={isBn ? 'চলমান' : 'IN PROGRESS'}
            value={ticketCounts.inProgress}
            subtitle={isBn ? 'কাজ বা পর্যালোচনা চলছে' : 'Assigned or active'}
            icon={Clock}
            accent="teal"
            onClick={() =>
              setStatusFilter(statusFilter === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS')
            }
          />
          <KpiCard
            label={isBn ? 'সমাধান হয়েছে' : 'RESOLVED'}
            value={ticketCounts.resolved}
            subtitle={isBn ? 'সম্পন্ন অনুরোধ' : 'Completed requests'}
            icon={CheckCircle2}
            accent="slate"
            onClick={() => setStatusFilter(statusFilter === 'RESOLVED' ? 'ALL' : 'RESOLVED')}
          />
        </div>
      )}

      {/* 2. Clean Underline Tabs + Single Action Button Set */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'maintenance'}
            onClick={() => {
              setActiveTab('maintenance');
              setStatusFilter('ALL');
            }}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'maintenance'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'মেরামত অনুরোধ' : 'Repairs'}
            {activeTab === 'maintenance' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'complaints'}
            onClick={() => {
              setActiveTab('complaints');
              setStatusFilter('ALL');
            }}
            className={`relative px-4 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'complaints'
                ? 'text-[#0D1828]'
                : 'text-[#687282] hover:text-[#0D1828]'
            }`}
          >
            {isBn ? 'অভিযোগসমূহ' : 'Complaints'}
            {activeTab === 'complaints' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#123B36]" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 pb-2 sm:pb-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setComplaintDialogOpen(true)}
            className="h-9 rounded-xl border-[#CBD5E1] bg-white text-[#0D1828] hover:bg-[#F8FAFC] gap-1.5 text-[13px] font-semibold"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 text-[#475565]" />
            {isBn ? 'অভিযোগ জানান' : 'Submit Complaint'}
          </Button>
          <Button
            size="sm"
            onClick={() => setMaintDialogOpen(true)}
            className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5 text-[13px] font-semibold"
          >
            <Plus className="h-4 w-4 text-[#5EEAD4]" />
            {isBn ? 'মেরামত অনুরোধ' : 'Request Repair'}
          </Button>
        </div>
      </div>

      {/* 3. Search & Subtle Segmented Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Search className="h-3.5 w-3.5 text-[#687282] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              activeTab === 'maintenance'
                ? isBn
                  ? 'টিকিট নম্বর বা সমস্যা খুঁজুন...'
                  : 'Search ticket ID or issue...'
                : isBn
                  ? 'অভিযোগ নম্বর বা বিষয় খুঁজুন...'
                  : 'Search complaint ID or subject...'
            }
            className="h-9 w-full rounded-xl border border-[#CBD5E1] bg-white pl-8 pr-3 text-[13px] text-[#0D1828] placeholder:text-[#687282] outline-none focus:border-[#123B36]"
          />
        </div>
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold overflow-x-auto">
          {[
            { id: 'ALL', label: isBn ? 'সব' : 'All' },
            { id: 'OPEN', label: isBn ? 'নতুন' : 'Open' },
            { id: 'IN_PROGRESS', label: isBn ? 'চলমান' : 'In Progress' },
            { id: 'RESOLVED', label: isBn ? 'সমাধান' : 'Resolved' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white text-[#0D1828] shadow-xs'
                  : 'text-[#687282] hover:text-[#0D1828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Compact Full-Width Tables (Zero Endless Scrolling) */}
      {activeTab === 'maintenance' ? (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-2.5">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredMaintenance.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Wrench className="h-8 w-8 text-[#687282] mx-auto" />
              <div>
                <h3 className="text-[15px] font-semibold text-[#0D1828]">
                  {maintenanceTickets.length === 0
                    ? isBn
                      ? 'কোনো মেরামত অনুরোধ নেই'
                      : 'No repair requests yet'
                    : isBn
                      ? 'আপনার ফিল্টারের সাথে কোনো অনুরোধ মেলেনি'
                      : 'No requests match your filter'}
                </h3>
                <p className="text-[13px] text-[#687282] mt-0.5">
                  {maintenanceTickets.length === 0
                    ? isBn
                      ? 'ফ্ল্যাটে কোনো মেরামতের প্রয়োজন হলে যেকোনো সময় অনুরোধ জানান।'
                      : 'Need something fixed in your flat? Submit a repair request anytime.'
                    : isBn
                      ? 'অন্য স্ট্যাটাস বেছে নিন অথবা সার্চ পরিষ্কার করুন।'
                      : 'Try clearing your search or selecting a different status.'}
                </p>
              </div>
              {maintenanceTickets.length === 0 ? (
                <Button
                  size="sm"
                  onClick={() => setMaintDialogOpen(true)}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5 text-[#5EEAD4]" />
                  {isBn ? 'মেরামত অনুরোধ' : 'Request Repair'}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('ALL');
                  }}
                >
                  {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Compact Repairs Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13.5px]">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                      <th className="px-5 py-3">{isBn ? 'টিকিট ID' : 'Ticket ID'}</th>
                      <th className="px-4 py-3">{isBn ? 'সমস্যা' : 'Issue'}</th>
                      <th className="px-4 py-3">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                      <th className="px-4 py-3">{isBn ? 'অগ্রাধিকার' : 'Priority'}</th>
                      <th className="px-4 py-3">{isBn ? 'মিস্ত্রি' : 'Technician'}</th>
                      <th className="px-4 py-3">{isBn ? 'অবস্থা' : 'Status'}</th>
                      <th className="px-4 py-3">{isBn ? 'তারিখ' : 'Date'}</th>
                      <th className="px-5 py-3 text-right">{isBn ? 'বিস্তারিত' : 'View'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredMaintenance.map((m) => (
                      <tr
                        key={m.id}
                        onClick={() => setSelectedTicket(m)}
                        className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#0D1828] whitespace-nowrap">
                          {formatEntityId('maintenance', m.id)}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0D1828] max-w-[260px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="truncate">{m.title}</span>
                            {m.photo_url && (
                              <ImageIcon
                                className="h-3.5 w-3.5 text-[#687282] shrink-0"
                                title={isBn ? 'ছবি সংযুক্ত আছে' : 'Has photo'}
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#475565] whitespace-nowrap">
                          {m.category}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getPriorityBadge(m.priority)}
                        </td>
                        <td className="px-4 py-3 text-[#334153] whitespace-nowrap">
                          {m.mechanic_name || (
                            <span className="text-[#687282]">
                              {isBn ? 'নির্ধারণ বাকি' : 'Unassigned'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={m.status} label={formatHumanLabel(m.status)} />
                        </td>
                        <td className="px-4 py-3 text-[#687282] whitespace-nowrap">
                          {formatDate(m.created_at)}
                        </td>
                        <td
                          className="px-5 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedTicket(m)}
                            title={isBn ? 'বিস্তারিত দেখুন' : 'View details'}
                            className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475565] hover:text-[#0D1828] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Repair Rows */}
              <div className="md:hidden divide-y divide-[#E2E8F0]">
                {filteredMaintenance.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedTicket(m)}
                    className="w-full text-left p-4 hover:bg-[#F8FAFC] transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#0D1828] truncate">
                          {m.title}
                        </div>
                        <div className="text-[12px] text-[#687282] mt-0.5">
                          <span className="font-mono">{formatEntityId('maintenance', m.id)}</span> ·{' '}
                          {m.category} · {formatDate(m.created_at)}
                        </div>
                      </div>
                      <StatusBadge status={m.status} label={formatHumanLabel(m.status)} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#475565]">
                      <span>
                        {m.mechanic_name
                          ? `${isBn ? 'মিস্ত্রি:' : 'Tech:'} ${m.mechanic_name}`
                          : isBn
                            ? 'মিস্ত্রি নির্ধারণ বাকি'
                            : 'Unassigned'}
                      </span>
                      {getPriorityBadge(m.priority)}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-2.5">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <MessageSquareWarning className="h-8 w-8 text-[#687282] mx-auto" />
              <h3 className="text-[15px] font-semibold text-[#0D1828]">
                {complaints.length === 0
                  ? isBn
                    ? 'কোনো অভিযোগ নেই'
                    : 'No complaints submitted'
                  : isBn
                    ? 'আপনার ফিল্টারের সাথে কোনো অভিযোগ মেলেনি'
                    : 'No complaints match your filter'}
              </h3>
              <p className="text-[13px] text-[#687282]">
                {complaints.length === 0
                  ? isBn
                    ? 'ভবন ব্যবস্থাপনা কর্তৃপক্ষের কাছে সরাসরি অভিযোগ বা মতামত পাঠাতে পারেন।'
                    : 'Send private feedback or building issues directly to management.'
                  : isBn
                    ? 'অন্য স্ট্যাটাস বেছে নিন অথবা সার্চ পরিষ্কার করুন।'
                    : 'Try clearing your search or selecting a different status.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Compact Complaints Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13.5px]">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#475565]">
                      <th className="px-5 py-3">{isBn ? 'অভিযোগ ID' : 'Complaint ID'}</th>
                      <th className="px-4 py-3">{isBn ? 'বিষয়' : 'Subject'}</th>
                      <th className="px-4 py-3">{isBn ? 'ম্যানেজমেন্ট উত্তর' : 'Reply'}</th>
                      <th className="px-4 py-3">{isBn ? 'অবস্থা' : 'Status'}</th>
                      <th className="px-4 py-3">{isBn ? 'তারিখ' : 'Date'}</th>
                      <th className="px-5 py-3 text-right">{isBn ? 'বিস্তারিত' : 'View'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredComplaints.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedComplaint(c)}
                        className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#0D1828] whitespace-nowrap">
                          {formatEntityId('complaint', c.id)}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0D1828] max-w-[280px]">
                          <div className="truncate">{c.subject}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {c.response ? (
                            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0F766E]">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              {isBn ? 'উত্তর দেওয়া হয়েছে' : 'Replied'}
                            </span>
                          ) : (
                            <span className="text-[12.5px] text-[#687282]">
                              {isBn ? 'অপেক্ষমান' : 'Pending'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={c.status} label={formatHumanLabel(c.status)} />
                        </td>
                        <td className="px-4 py-3 text-[#687282] whitespace-nowrap">
                          {formatDate(c.created_at)}
                        </td>
                        <td
                          className="px-5 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedComplaint(c)}
                            title={isBn ? 'বিস্তারিত দেখুন' : 'View details'}
                            className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] inline-flex items-center justify-center text-[#475565] hover:text-[#0D1828] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Complaint Rows */}
              <div className="md:hidden divide-y divide-[#E2E8F0]">
                {filteredComplaints.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedComplaint(c)}
                    className="w-full text-left p-4 hover:bg-[#F8FAFC] transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#0D1828] truncate">
                          {c.subject}
                        </div>
                        <div className="text-[12px] text-[#687282] mt-0.5">
                          <span className="font-mono">{formatEntityId('complaint', c.id)}</span> ·{' '}
                          {formatDate(c.created_at)}
                        </div>
                      </div>
                      <StatusBadge status={c.status} label={formatHumanLabel(c.status)} />
                    </div>
                    <div className="text-[12px] text-[#687282]">
                      {c.response
                        ? isBn
                          ? 'ম্যানেজমেন্ট উত্তর দিয়েছে'
                          : 'Management replied'
                        : isBn
                          ? 'উত্তরের অপেক্ষায়'
                          : 'Awaiting reply'}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* REPAIR TICKET DETAIL MODAL */}
      <Dialog
        open={Boolean(selectedTicket)}
        onOpenChange={(open) => !open && setSelectedTicket(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl border-[#E2E8F0] p-0 overflow-hidden">
          {selectedTicket && (
            <>
              <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0]">
                <div className="flex items-center justify-between gap-2 pr-6">
                  <span className="font-mono text-[12px] font-semibold text-[#687282]">
                    {formatEntityId('maintenance', selectedTicket.id)} · {selectedTicket.category} ·{' '}
                    {formatDate(selectedTicket.created_at)}
                  </span>
                </div>
                <DialogTitle className="text-[16px] font-semibold text-[#0D1828] mt-1">
                  {selectedTicket.title}
                </DialogTitle>
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  {getPriorityBadge(selectedTicket.priority)}
                  <StatusBadge
                    status={selectedTicket.status}
                    label={formatHumanLabel(selectedTicket.status)}
                  />
                </div>
              </DialogHeader>

              <div className="px-6 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
                {/* 4-Stage Progress Stepper */}
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3">
                  <RepairProgressStepper status={selectedTicket.status} isBn={isBn} />
                </div>

                {/* Description */}
                {selectedTicket.description && (
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                      {isBn ? 'বিবরণ' : 'Description'}
                    </div>
                    <p className="text-[13.5px] text-[#334153] leading-relaxed whitespace-pre-line">
                      {selectedTicket.description}
                    </p>
                  </div>
                )}

                {/* Technician Info */}
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px] text-[#475565]">
                    <UserCheck className="h-4 w-4 text-[#0F766E] shrink-0" />
                    {selectedTicket.mechanic_name ? (
                      <span>
                        {isBn ? 'মিস্ত্রি:' : 'Technician:'}{' '}
                        <strong className="text-[#0D1828] font-semibold">
                          {selectedTicket.mechanic_name}
                        </strong>
                      </span>
                    ) : (
                      <span className="text-[#687282]">
                        {isBn ? 'মিস্ত্রি নির্ধারণ বাকি আছে' : 'Awaiting technician assignment'}
                      </span>
                    )}
                  </div>
                  {selectedTicket.mechanic_phone && (
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(selectedTicket.mechanic_phone)}
                      title={isBn ? 'ফোন নম্বর কপি করুন' : 'Copy phone number'}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#334153] transition-colors"
                    >
                      <span>{selectedTicket.mechanic_phone}</span>
                      {copiedPhone === selectedTicket.mechanic_phone ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#687282]" />
                      )}
                    </button>
                  )}
                </div>

                {/* Attached Photo */}
                {selectedTicket.photo_url && (
                  <div className="space-y-1.5">
                    <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                      {isBn ? 'সংযুক্ত ছবি' : 'Attached Photo'}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewPhotoUrl(getDocumentUrl(selectedTicket.photo_url))}
                      className="block w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] hover:opacity-95 transition-opacity"
                    >
                      <img
                        src={getDocumentUrl(selectedTicket.photo_url)}
                        alt={selectedTicket.title}
                        className="w-full max-h-[220px] object-cover"
                      />
                    </button>
                  </div>
                )}
              </div>

              <DialogFooter className="px-6 py-3.5 border-t border-[#E2E8F0]">
                <Button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* COMPLAINT DETAIL MODAL */}
      <Dialog
        open={Boolean(selectedComplaint)}
        onOpenChange={(open) => !open && setSelectedComplaint(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl border-[#E2E8F0] p-0 overflow-hidden">
          {selectedComplaint && (
            <>
              <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0]">
                <div className="flex items-center justify-between gap-2 pr-6">
                  <span className="font-mono text-[12px] font-semibold text-[#687282]">
                    {formatEntityId('complaint', selectedComplaint.id)} ·{' '}
                    {formatDate(selectedComplaint.created_at)}
                  </span>
                  <StatusBadge
                    status={selectedComplaint.status}
                    label={formatHumanLabel(selectedComplaint.status)}
                  />
                </div>
                <DialogTitle className="text-[16px] font-semibold text-[#0D1828] mt-1">
                  {selectedComplaint.subject}
                </DialogTitle>
              </DialogHeader>

              <div className="px-6 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="space-y-1">
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                    {isBn ? 'অভিযোগের বিবরণ' : 'Complaint Details'}
                  </div>
                  <p className="text-[13.5px] text-[#334153] leading-relaxed whitespace-pre-line">
                    {selectedComplaint.description}
                  </p>
                </div>

                {selectedComplaint.response ? (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#687282]">
                      <span>{isBn ? 'ম্যানেজমেন্টের উত্তর' : 'Management Reply'}</span>
                      {selectedComplaint.responded_at && (
                        <span>{formatDate(selectedComplaint.responded_at)}</span>
                      )}
                    </div>
                    <p className="text-[13.5px] text-[#0D1828] leading-relaxed whitespace-pre-line">
                      {selectedComplaint.response}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] text-[#687282]">
                    {isBn
                      ? 'ভবন কর্তৃপক্ষ এখনো উত্তর দেয়নি।'
                      : 'Management has not replied yet.'}
                  </div>
                )}
              </div>

              <DialogFooter className="px-6 py-3.5 border-t border-[#E2E8F0]">
                <Button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* NEW MAINTENANCE REQUEST DIALOG */}
      <Dialog open={maintDialogOpen} onOpenChange={setMaintDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#E2E8F0]">
          <form onSubmit={handleCreateMaintenance}>
            <DialogHeader>
              <DialogTitle className="text-[16px] font-semibold text-[#0D1828]">
                {isBn ? 'নতুন মেরামত অনুরোধ' : 'Request a Repair'}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#687282]">
                {isBn
                  ? 'আপনার ফ্ল্যাটের সমস্যার বিবরণ লিখুন এবং চাইলে ছবি যুক্ত করুন।'
                  : 'Describe what needs fixing in your flat and optionally attach a photo.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-[13px]">
              <div className="space-y-1.5">
                <Label htmlFor="maint_title">{isBn ? 'সমস্যার শিরোনাম *' : 'Issue Title *'}</Label>
                <Input
                  id="maint_title"
                  placeholder={
                    isBn
                      ? 'যেমন: বাথরুমের কল থেকে পানি পড়ছে'
                      : 'e.g. Bathroom tap leaking'
                  }
                  value={maintTitle}
                  onChange={(e) => setMaintTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{isBn ? 'ক্যাটাগরি' : 'Category'}</Label>
                  <Select value={maintCategory} onValueChange={setMaintCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Plumbing">Plumbing</SelectItem>
                      <SelectItem value="Electrical">Electrical</SelectItem>
                      <SelectItem value="HVAC">HVAC / Air Con</SelectItem>
                      <SelectItem value="Carpentry">Carpentry</SelectItem>
                      <SelectItem value="Appliance">Appliance</SelectItem>
                      <SelectItem value="General">General Repair</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{isBn ? 'অগ্রাধিকার' : 'Priority'}</Label>
                  <Select value={maintPriority} onValueChange={setMaintPriority}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">{isBn ? 'কম' : 'Low'}</SelectItem>
                      <SelectItem value="MEDIUM">{isBn ? 'সাধারণ' : 'Normal'}</SelectItem>
                      <SelectItem value="HIGH">{isBn ? 'উচ্চ' : 'High'}</SelectItem>
                      <SelectItem value="URGENT">{isBn ? 'জরুরি' : 'Emergency'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="maint_desc">{isBn ? 'বিস্তারিত বিবরণ' : 'Details'}</Label>
                <textarea
                  id="maint_desc"
                  rows={3}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0D1828] placeholder:text-[#687282] focus-visible:outline-none focus-visible:border-[#123B36]"
                  placeholder={
                    isBn
                      ? 'সমস্যাটি সম্পর্কে বিস্তারিত লিখুন...'
                      : 'Add any helpful details for the technician...'
                  }
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                />
              </div>

              {/* Optional Issue Photo Upload */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-[#475565]" />
                  {isBn ? 'সমস্যার ছবি' : 'Issue Photo'}{' '}
                  <span className="text-[#687282] font-normal">
                    {isBn ? '(ঐচ্ছিক, সর্বোচ্চ ২MB)' : '(optional, max 2MB)'}
                  </span>
                </Label>
                <input
                  ref={maintPhotoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleMaintPhotoUpload}
                />
                {maintPhotoUrl ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getDocumentUrl(maintPhotoUrl)}
                        alt="Issue preview"
                        className="h-12 w-12 rounded-lg object-cover border border-[#E2E8F0]"
                      />
                      <span className="text-[12.5px] font-medium text-[#0D1828] truncate">
                        {maintPhotoName || (isBn ? 'ছবি যুক্ত হয়েছে' : 'Photo attached')}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMaintPhotoUrl('');
                        setMaintPhotoName('');
                      }}
                      className="h-8 px-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => maintPhotoInputRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-[#CBD5E1] hover:border-[#123B36] hover:bg-[#F8FAFC] px-3 py-3 text-center flex items-center justify-center gap-2 text-[12.5px] text-[#475565] transition-colors disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
                        {isBn ? 'আপলোড হচ্ছে...' : 'Uploading photo...'}
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 text-[#475565]" />
                        {isBn ? 'JPG, PNG বা WEBP ছবি যুক্ত করুন' : 'Attach JPG, PNG, or WEBP photo'}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintDialogOpen(false)}>
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={submittingMaint || uploadingPhoto}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
              >
                {submittingMaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submittingMaint
                  ? isBn
                    ? 'জমা হচ্ছে...'
                    : 'Submitting...'
                  : isBn
                    ? 'অনুরোধ পাঠান'
                    : 'Submit Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* NEW COMPLAINT DIALOG */}
      <Dialog open={complaintDialogOpen} onOpenChange={setComplaintDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#E2E8F0]">
          <form onSubmit={handleCreateComplaint}>
            <DialogHeader>
              <DialogTitle className="text-[16px] font-semibold text-[#0D1828]">
                {isBn ? 'অভিযোগ জমা দিন' : 'Submit a Complaint'}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#687282]">
                {isBn
                  ? 'আপনার অভিযোগ সরাসরি ভবন কর্তৃপক্ষের কাছে পৌঁছাবে।'
                  : 'Your complaint is sent privately to property management.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-[13px]">
              <div className="space-y-1.5">
                <Label htmlFor="complaint_subject">{isBn ? 'বিষয় *' : 'Subject *'}</Label>
                <Input
                  id="complaint_subject"
                  placeholder={
                    isBn
                      ? 'যেমন: রাতে পাশের ফ্ল্যাটে উচ্চ শব্দ'
                      : 'e.g. Loud noise during late hours'
                  }
                  value={complaintSubject}
                  onChange={(e) => setComplaintSubject(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="complaint_desc">{isBn ? 'বিস্তারিত বিবরণ *' : 'Details *'}</Label>
                <textarea
                  id="complaint_desc"
                  rows={4}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0D1828] placeholder:text-[#687282] focus-visible:outline-none focus-visible:border-[#123B36]"
                  placeholder={
                    isBn ? 'অভিযোগের বিস্তারিত লিখুন...' : 'Describe the issue clearly...'
                  }
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setComplaintDialogOpen(false)}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={submittingComplaint}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
              >
                {submittingComplaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submittingComplaint
                  ? isBn
                    ? 'জমা হচ্ছে...'
                    : 'Submitting...'
                  : isBn
                    ? 'অভিযোগ পাঠান'
                    : 'Submit Complaint'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Photo Preview Dialog */}
      <Dialog
        open={Boolean(previewPhotoUrl)}
        onOpenChange={(open) => !open && setPreviewPhotoUrl(null)}
      >
        <DialogContent className="max-w-xl p-3 rounded-2xl border-[#E2E8F0]">
          <DialogHeader className="px-2 pt-1 pb-2">
            <DialogTitle className="text-[15px] font-semibold text-[#0D1828]">
              {isBn ? 'সংযুক্ত ছবি' : 'Attached Photo'}
            </DialogTitle>
          </DialogHeader>
          {previewPhotoUrl && (
            <div className="rounded-xl overflow-hidden bg-[#F8FAFC] flex items-center justify-center max-h-[70vh]">
              <img
                src={previewPhotoUrl}
                alt="Maintenance issue attachment"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
