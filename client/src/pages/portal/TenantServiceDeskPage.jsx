import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
  Image as ImageIcon,
  Loader2,
  MessageSquareWarning,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';

const PROGRESS_STAGES = [
  { key: 'OPEN', label: 'Open' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

function getStageIndex(status) {
  const s = String(status || 'OPEN').toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 3;
  if (s === 'IN_PROGRESS') return 2;
  if (s === 'ASSIGNED') return 1;
  return 0;
}

function RepairProgressStepper({ status }) {
  const upper = String(status || 'OPEN').toUpperCase();
  if (upper === 'CANCELLED') {
    return (
      <span className="text-[11px] font-medium text-[#475569] italic">Request cancelled</span>
    );
  }
  const activeIdx = getStageIndex(upper);

  return (
    <div className="flex items-center gap-1.5 w-full">
      {PROGRESS_STAGES.map((stage, idx) => {
        const done = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <React.Fragment key={stage.key}>
            <div className="flex items-center gap-1 shrink-0">
              <span
                className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold transition-colors ${
                  done
                    ? isCurrent && upper !== 'RESOLVED' && upper !== 'CLOSED'
                      ? 'bg-[#147A6E] text-white ring-2 ring-[#147A6E]/25'
                      : 'bg-[#10B981] text-white'
                    : 'bg-[#E5EAEB] text-[#475569]'
                }`}
              >
                {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
              </span>
              <span
                className={`text-[10.5px] font-medium hidden sm:inline ${
                  done ? 'text-[#0F172A]' : 'text-[#475569]'
                }`}
              >
                {stage.label}
              </span>
            </div>
            {idx < PROGRESS_STAGES.length - 1 && (
              <div
                className={`h-0.5 flex-1 rounded-full min-w-[10px] ${
                  idx < activeIdx ? 'bg-[#10B981]' : 'bg-[#E5EAEB]'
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
  const outletContext = useOutletContext() || {};
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState(null);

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

  const fetchServiceData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [mRes, cRes] = await Promise.all([
        api.get('/portal/maintenance'),
        api.get('/portal/complaints'),
      ]);
      setMaintenanceTickets(Array.isArray(mRes.data?.data || mRes.data) ? mRes.data?.data || mRes.data : []);
      setComplaints(Array.isArray(cRes.data?.data || cRes.data) ? cRes.data?.data || cRes.data : []);
    } catch (err) {
      console.error('Failed to load service desk data:', err);
      setLoadError(err.message || 'Could not load service requests');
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
      toast.error('Photo must be 2MB or smaller');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Allowed photo formats: JPG, PNG, or WEBP');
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
      toast.success('Issue photo attached');
    } catch (err) {
      toast.error(err.message || 'Failed to upload issue photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    if (maintTitle.trim().length < 3) {
      toast.error('Please enter a descriptive issue title (min 3 characters)');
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

      toast.success('Maintenance ticket submitted to management');
      setMaintDialogOpen(false);
      setMaintTitle('');
      setMaintDesc('');
      setMaintCategory('Plumbing');
      setMaintPriority('MEDIUM');
      setMaintPhotoUrl('');
      setMaintPhotoName('');
      fetchServiceData();
      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      console.error('Failed to submit maintenance request:', err);
      toast.error(err.message || 'Failed to submit request');
    } finally {
      setSubmittingMaint(false);
    }
  };

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    if (complaintSubject.trim().length < 3 || complaintDesc.trim().length < 5) {
      toast.error('Please provide a clear subject and complaint description');
      return;
    }

    try {
      setSubmittingComplaint(true);
      await api.post('/portal/complaints', {
        subject: complaintSubject.trim(),
        description: complaintDesc.trim(),
      });

      toast.success('Complaint submitted for property review');
      setComplaintDialogOpen(false);
      setComplaintSubject('');
      setComplaintDesc('');
      fetchServiceData();
      outletContext?.refreshPortalSummary?.();
    } catch (err) {
      console.error('Failed to submit complaint:', err);
      toast.error(err.message || 'Failed to submit complaint');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'URGENT':
      case 'EMERGENCY':
        return <StatusBadge status="EMERGENCY" label="Emergency" />;
      case 'HIGH':
        return <StatusBadge status="HIGH" label="High" />;
      case 'LOW':
        return <StatusBadge status="LOW" label="Low" />;
      default:
        return <StatusBadge status="NORMAL" label="Normal" />;
    }
  };

  const ticketCounts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    maintenanceTickets.forEach((m) => {
      const s = String(m.status || '').toUpperCase();
      if (s === 'RESOLVED' || s === 'CLOSED') resolved += 1;
      else if (s === 'IN_PROGRESS' || s === 'ASSIGNED') inProgress += 1;
      else if (s !== 'CANCELLED') open += 1;
    });
    return { open, inProgress, resolved };
  }, [maintenanceTickets]);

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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchServiceData}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-4">
          <Tabs defaultValue="maintenance" className="space-y-4">
            {/* Compact Toolbar: Tabs + Search + Filter + Primary Actions */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TabsList className="bg-white border border-[#E5EAEB] p-1 rounded-xl">
                  <TabsTrigger
                    value="maintenance"
                    className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-[#147A6E] data-[state=active]:text-white"
                  >
                    <Wrench className="h-3.5 w-3.5" /> Maintenance ({maintenanceTickets.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="complaints"
                    className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-[#147A6E] data-[state=active]:text-white"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" /> Complaints ({complaints.length})
                  </TabsTrigger>
                </TabsList>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => setMaintDialogOpen(true)}
                    className="h-9 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5 text-[12.5px] font-semibold"
                  >
                    <PlusCircle className="h-4 w-4" /> Request Repair
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setComplaintDialogOpen(true)}
                    className="h-9 rounded-lg border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F4F7FA] gap-1.5 text-[12.5px] font-semibold"
                  >
                    <MessageSquareWarning className="h-4 w-4 text-[#147A6E]" /> Lodge Complaint
                  </Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search MNT- or keyword..."
                    className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 text-[12.5px] text-[#0F172A] placeholder:text-slate-500 outline-none focus:border-[#147A6E]"
                  />
                </div>
                <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-[11.5px] font-semibold overflow-x-auto">
                  {[
                    { id: 'ALL', label: 'All' },
                    { id: 'OPEN', label: 'Open' },
                    { id: 'IN_PROGRESS', label: 'In Progress' },
                    { id: 'RESOLVED', label: 'Resolved' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                        statusFilter === tab.id
                          ? 'bg-[#147A6E] text-white'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

        {/* TAB 1: MAINTENANCE */}
        <TabsContent value="maintenance" className="space-y-3.5">
          {loading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredMaintenance.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-10 text-center space-y-3">
              <Wrench className="h-8 w-8 text-[#94A3B8] mx-auto" />
              <div>
                <h3 className="text-[14px] font-bold text-[#0F172A]">
                  {maintenanceTickets.length === 0
                    ? 'No maintenance tickets yet'
                    : 'No tickets match your filter'}
                </h3>
                <p className="text-[12.5px] text-[#475569] mt-0.5">
                  {maintenanceTickets.length === 0
                    ? 'Everything looks good in your flat. Need a repair? Open a ticket anytime.'
                    : 'Try clearing your search or selecting a different status filter.'}
                </p>
              </div>
              {maintenanceTickets.length === 0 ? (
                <Button
                  size="sm"
                  onClick={() => setMaintDialogOpen(true)}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-lg gap-1.5"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Request Repair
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
                  Reset Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredMaintenance.map((m) => (
                <article
                  key={m.id}
                  className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {m.photo_url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewPhotoUrl(getDocumentUrl(m.photo_url))}
                          className="h-14 w-14 rounded-lg overflow-hidden border border-[#E5EAEB] shrink-0 hover:opacity-90 transition-opacity"
                          title="View attached photo"
                        >
                          <img
                            src={getDocumentUrl(m.photo_url)}
                            alt={m.title}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-[#E6F4F2] text-[#147A6E] flex items-center justify-center shrink-0">
                          <Wrench className="h-4.5 w-4.5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#0F766E]">
                            {formatEntityId('maintenance', m.id)}
                          </span>
                          <span className="text-[11px] text-[#94A3B8]">·</span>
                          <span className="text-[11.5px] text-[#475569]">{m.category}</span>
                          <span className="text-[11px] text-[#94A3B8]">·</span>
                          <span className="text-[11.5px] text-[#475569]">
                            {formatDate(m.created_at)}
                          </span>
                        </div>
                        <h3 className="text-[14.5px] font-bold text-[#0F172A] mt-0.5">
                          {m.title}
                        </h3>
                        {m.description && (
                          <p className="text-[12.5px] text-[#475569] mt-1 leading-relaxed">
                            {m.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {getPriorityBadge(m.priority)}
                      <StatusBadge status={m.status} label={formatHumanLabel(m.status)} />
                    </div>
                  </div>

                  {/* 4-Stage Visual Repair Progress Stepper */}
                  <div className="rounded-lg bg-[#F7F9FA] border border-[#EEF2F6] px-3.5 py-2.5">
                    <RepairProgressStepper status={m.status} />
                  </div>

                  {/* Footer: Mechanic & Photo link */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2 text-[#475569]">
                      <UserCheck className="h-4 w-4 text-[#147A6E] shrink-0" />
                      {m.mechanic_name ? (
                        <>
                          <span>
                            Technician:{' '}
                            <strong className="text-[#0F172A]">{m.mechanic_name}</strong>
                          </span>
                          {m.mechanic_phone && (
                            <a
                              href={`tel:${m.mechanic_phone}`}
                              className="inline-flex items-center gap-1 rounded-md bg-[#E6F4F2] text-[#0F766E] px-2 py-0.5 font-mono text-[11px] font-semibold hover:bg-[#D0EBE7] transition-colors"
                            >
                              <Phone className="h-3 w-3" /> {m.mechanic_phone}
                            </a>
                          )}
                        </>
                      ) : (
                        <span className="italic text-[#475569]">Awaiting mechanic assignment</span>
                      )}
                    </div>

                    {m.photo_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewPhotoUrl(getDocumentUrl(m.photo_url))}
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#147A6E] hover:underline"
                      >
                        <ImageIcon className="h-3.5 w-3.5" /> View Issue Photo
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: COMPLAINTS */}
        <TabsContent value="complaints" className="space-y-3.5">
          {loading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-10 text-center space-y-2">
              <MessageSquareWarning className="h-8 w-8 text-[#94A3B8] mx-auto" />
              <h3 className="text-[14px] font-bold text-[#0F172A]">
                {complaints.length === 0 ? 'No complaints logged' : 'No complaints match your filter'}
              </h3>
              <p className="text-[12.5px] text-[#475569]">
                {complaints.length === 0
                  ? 'Submit private feedback or building complaints directly to management.'
                  : 'Try clearing your search or selecting a different status filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredComplaints.map((c) => (
                <article
                  key={c.id}
                  className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0F766E]">
                          {formatEntityId('complaint', c.id)}
                        </span>
                        <span className="text-[11px] text-[#94A3B8]">·</span>
                        <span className="text-[11.5px] text-[#475569]">
                          {formatDate(c.created_at)}
                        </span>
                      </div>
                      <h3 className="text-[14.5px] font-bold text-[#0F172A] mt-0.5">{c.subject}</h3>
                    </div>
                    <StatusBadge status={c.status} label={formatHumanLabel(c.status)} />
                  </div>

                  <p className="text-[12.5px] text-[#475569] leading-relaxed">{c.description}</p>

                  {c.response && (
                    <div className="rounded-lg border border-[#147A6E]/25 bg-[#E6F4F2]/60 px-3.5 py-2.5 text-[12px] text-[#0F172A]">
                      <span className="font-semibold text-[#0F766E] block text-[10.5px] uppercase tracking-[0.4px] mb-0.5">
                        Management Reply{c.responded_at ? ` · ${formatDate(c.responded_at)}` : ''}
                      </span>
                      <p className="leading-relaxed">{c.response}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </TabsContent>
          </Tabs>
        </div>

        {/* Right-Rail Sticky Summary & Repair Guide */}
        <aside className="xl:col-span-4 xl:sticky xl:top-4 space-y-4">
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
            <h3 className="text-[15px] font-bold text-[#0F172A] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#147A6E]" />
              Ticket Summary
            </h3>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="text-[20px] font-bold text-amber-800 tabular-nums">
                  {ticketCounts.open}
                </div>
                <div className="text-[11px] font-semibold text-amber-800 mt-0.5">Open</div>
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                <div className="text-[20px] font-bold text-sky-800 tabular-nums">
                  {ticketCounts.inProgress}
                </div>
                <div className="text-[11px] font-semibold text-sky-800 mt-0.5">Active</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-[20px] font-bold text-emerald-800 tabular-nums">
                  {ticketCounts.resolved}
                </div>
                <div className="text-[11px] font-semibold text-emerald-800 mt-0.5">Resolved</div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#EEF2F6] text-[12.5px] text-[#334155]">
              <div className="font-bold text-[#0F172A]">Repair &amp; Response Guide</div>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-[#0F172A]">Emergency:</strong> Active leaks or power outages are prioritized immediately.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#147A6E] mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-[#0F172A]">Attach a photo:</strong> Helps management assign the right plumber or electrician faster.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-[#0F172A]">Private complaints:</strong> Only property management sees your submitted complaints and replies.
                  </span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                onClick={() => setMaintDialogOpen(true)}
                className="h-9 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs font-semibold gap-1"
              >
                <PlusCircle className="h-3.5 w-3.5" /> New Repair
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setComplaintDialogOpen(true)}
                className="h-9 rounded-lg border-[#CBD5E1] text-[#334155] text-xs font-semibold"
              >
                Complaint
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {/* NEW MAINTENANCE REQUEST DIALOG */}
      <Dialog open={maintDialogOpen} onOpenChange={setMaintDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#EEF2F6]">
          <form onSubmit={handleCreateMaintenance}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-[#0F172A]">
                <Wrench className="h-5 w-5 text-[#147A6E]" /> New Maintenance Request
              </DialogTitle>
              <DialogDescription className="text-[12px]">
                Describe the repair required in your apartment unit and optionally attach a photo.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="maint_title">Issue Title *</Label>
                <Input
                  id="maint_title"
                  placeholder="e.g. Master bathroom tap dripping continuously"
                  value={maintTitle}
                  onChange={(e) => setMaintTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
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
                  <Label>Priority</Label>
                  <Select value={maintPriority} onValueChange={setMaintPriority}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low (Cosmetic)</SelectItem>
                      <SelectItem value="MEDIUM">Normal</SelectItem>
                      <SelectItem value="HIGH">High (Needs Attention)</SelectItem>
                      <SelectItem value="URGENT">Emergency (Leak / Outage)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="maint_desc">Detailed Description</Label>
                <textarea
                  id="maint_desc"
                  rows={3}
                  className="w-full rounded-md border border-[#D4DCDF] bg-white px-3 py-2 text-xs shadow-sm placeholder:text-[#64748B] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#147A6E]"
                  placeholder="Help our technician diagnose and fix the issue..."
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                />
              </div>

              {/* Optional Issue Photo Upload */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-[#147A6E]" />
                  Issue Photo <span className="text-[#475569] font-normal">(optional, max 2MB)</span>
                </Label>
                <input
                  ref={maintPhotoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleMaintPhotoUpload}
                />
                {maintPhotoUrl ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#147A6E]/30 bg-[#E6F4F2]/40 p-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getDocumentUrl(maintPhotoUrl)}
                        alt="Issue preview"
                        className="h-12 w-12 rounded-lg object-cover border border-[#E5EAEB]"
                      />
                      <span className="text-[11.5px] font-medium text-[#0F172A] truncate">
                        {maintPhotoName || 'Photo attached'}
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
                      className="h-8 px-2 text-[#DC2626] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => maintPhotoInputRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-[#CBD5E1] hover:border-[#147A6E] hover:bg-[#F7F9FA] px-3 py-3 text-center flex items-center justify-center gap-2 text-[12px] text-[#475569] transition-colors disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#147A6E]" /> Uploading photo...
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 text-[#147A6E]" /> Attach JPG, PNG, or WEBP photo
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submittingMaint || uploadingPhoto}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5"
              >
                {submittingMaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submittingMaint ? 'Submitting...' : 'Submit Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* NEW COMPLAINT DIALOG */}
      <Dialog open={complaintDialogOpen} onOpenChange={setComplaintDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#EEF2F6]">
          <form onSubmit={handleCreateComplaint}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-[#0F172A]">
                <MessageSquareWarning className="h-5 w-5 text-[#147A6E]" /> Lodge Resident Complaint
              </DialogTitle>
              <DialogDescription className="text-[12px]">
                Submit an issue or feedback directly to property management for private resolution.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="complaint_subject">Subject *</Label>
                <Input
                  id="complaint_subject"
                  placeholder="e.g. Loud noise during late night hours"
                  value={complaintSubject}
                  onChange={(e) => setComplaintSubject(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="complaint_desc">Complaint Details *</Label>
                <textarea
                  id="complaint_desc"
                  rows={4}
                  className="w-full rounded-md border border-[#D4DCDF] bg-white px-3 py-2 text-xs shadow-sm placeholder:text-[#64748B] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#147A6E]"
                  placeholder="Describe the complaint in detail..."
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setComplaintDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submittingComplaint}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5"
              >
                {submittingComplaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submittingComplaint ? 'Submitting...' : 'Lodge Complaint'}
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
        <DialogContent className="max-w-xl p-3 rounded-2xl border-[#EEF2F6]">
          <DialogHeader className="px-2 pt-1 pb-2">
            <DialogTitle className="text-[14px] font-bold text-[#0F172A]">
              Attached Maintenance Photo
            </DialogTitle>
          </DialogHeader>
          {previewPhotoUrl && (
            <div className="rounded-xl overflow-hidden bg-[#F4F7FA] flex items-center justify-center max-h-[70vh]">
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
