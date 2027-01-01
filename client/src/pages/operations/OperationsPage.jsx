import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { formatDate, formatMoney, formatHumanLabel, formatEntityId, getDocumentUrl, getTodayDhaka } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Wrench,
  MessageSquareWarning,
  Bell,
  Users,
  PlusCircle,
  Clock,
  Pin,
  CheckCircle2,
  AlertCircle,
  Building2,
  Trash2,
  Send,
  Phone,
  ArrowRight,
  ShieldAlert,
  Image as ImageIcon,
  RefreshCw,
  Receipt,
  Pencil,
} from 'lucide-react';

export default function OperationsPage() {
  const { user, hasPermission } = useAuth();
  const { isBn } = useWorkspaceLang();
  const location = useLocation();
  const navigate = useNavigate();

  const canMaint = hasPermission('maintenance.manage');
  const canComplaint = hasPermission('complaint.manage');
  const canNotice = hasPermission('notice.manage');
  const canMechanics = canMaint;

  const allowedTabs = [
    ...(canMaint ? ['maintenance'] : []),
    ...(canComplaint ? ['complaints'] : []),
    ...(canNotice ? ['notices'] : []),
    ...(canMechanics ? ['mechanics'] : []),
  ];

  const getTabFromPath = () => {
    let preferred = 'maintenance';
    if (location.pathname.includes('/complaints')) preferred = 'complaints';
    else if (location.pathname.includes('/notices')) preferred = 'notices';
    else if (location.pathname.includes('/mechanics')) preferred = 'mechanics';
    if (allowedTabs.length > 0 && !allowedTabs.includes(preferred)) {
      return allowedTabs[0];
    }
    return preferred;
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath);

  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location.pathname, canMaint, canComplaint, canNotice]);

  const handleTabChange = (val) => {
    setActiveTab(val);
    navigate(`/operations/${val}`);
  };

  // Shared data
  const [buildings, setBuildings] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [mechanics, setMechanics] = useState([]);

  const { selectedBuildingId: scopeBuildingId, canUseBuildingScope } = useBuildingScope();

  // Maintenance state
  const [maintenance, setMaintenance] = useState([]);
  const [loadingMaint, setLoadingMaint] = useState(false);
  const [maintSearch, setMaintSearch] = useState('');
  const [maintStatusFilter, setMaintStatusFilter] = useState('ALL');
  const [maintBuildingFilter, setMaintBuildingFilter] = useState(
    canUseBuildingScope && scopeBuildingId !== 'ALL' ? scopeBuildingId : 'ALL'
  );

  useEffect(() => {
    if (canUseBuildingScope) {
      setMaintBuildingFilter(scopeBuildingId !== 'ALL' ? scopeBuildingId : 'ALL');
    }
  }, [scopeBuildingId, canUseBuildingScope]);
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [maintSubmitting, setMaintSubmitting] = useState(false);
  const [maintForm, setMaintForm] = useState({
    building_id: '',
    unit_id: '',
    title: '',
    description: '',
    category: 'Plumbing',
    priority: 'MEDIUM',
  });
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [assignMechanicId, setAssignMechanicId] = useState('');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusForm, setStatusForm] = useState({
    status: '',
    cost: '',
    create_expense: true,
  });

  // Complaints state
  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('ALL');
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    tenant_id: '',
    subject: '',
    description: '',
  });
  const [respondModalOpen, setRespondModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [viewingComplaint, setViewingComplaint] = useState(null);
  const [responseForm, setResponseForm] = useState({
    status: 'RESOLVED',
    response: '',
  });

  // Notices state
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [viewingNotice, setViewingNotice] = useState(null);
  const [noticeSubmitting, setNoticeSubmitting] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    building_id: 'all',
    title: '',
    body: '',
    is_pinned: false,
    publish_on: getTodayDhaka(),
    expires_on: '',
  });

  // Mechanics state
  const [mechSearch, setMechSearch] = useState('');
  const [mechModalOpen, setMechModalOpen] = useState(false);
  const [mechSubmitting, setMechSubmitting] = useState(false);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [mechForm, setMechForm] = useState({
    name: '',
    skill: '',
    phone: '',
    address: '',
    is_active: true,
  });

  const fetchCommonData = async () => {
    const tasks = [];
    if (canMaint || canNotice) {
      tasks.push(
        api.get('/buildings?limit=100').then((r) => ({ key: 'buildings', data: r?.data || [] }))
      );
    }
    if (canComplaint) {
      tasks.push(
        api.get('/operations/complaint-targets').then((r) => ({ key: 'tenants', data: r?.data || [] }))
      );
    }
    if (canMechanics) {
      tasks.push(
        api.get('/mechanics').then((r) => ({ key: 'mechanics', data: r?.data || [] }))
      );
    }
    if (tasks.length === 0) return;

    const results = await Promise.allSettled(tasks);
    results.forEach((res) => {
      if (res.status !== 'fulfilled') return;
      if (res.value.key === 'buildings') setBuildings(res.value.data);
      if (res.value.key === 'tenants') setTenants(res.value.data);
      if (res.value.key === 'mechanics') setMechanics(res.value.data);
    });
  };

  const fetchMaintenance = async () => {
    try {
      setLoadingMaint(true);
      const res = await api.get('/maintenance?limit=50');
      setMaintenance(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load maintenance:', err);
    } finally {
      setLoadingMaint(false);
    }
  };

  const fetchComplaints = async () => {
    try {
      setLoadingComplaints(true);
      const res = await api.get('/complaints?limit=50');
      setComplaints(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load complaints:', err);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const fetchNotices = async () => {
    try {
      setLoadingNotices(true);
      const res = await api.get('/notices');
      setNotices(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load notices:', err);
    } finally {
      setLoadingNotices(false);
    }
  };

  useEffect(() => {
    fetchCommonData();
    if (canMaint) fetchMaintenance();
    if (canComplaint) fetchComplaints();
    if (canNotice) fetchNotices();
  }, [canMaint, canComplaint, canNotice]);

  // Maintenance Actions
  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    try {
      setMaintSubmitting(true);
      const payload = {
        building_id: Number(maintForm.building_id),
        unit_id: maintForm.unit_id ? Number(maintForm.unit_id) : null,
        title: maintForm.title,
        description: maintForm.description,
        category: maintForm.category,
        priority: maintForm.priority,
      };
      await api.post('/maintenance', payload);
      toast.success('Maintenance ticket opened');
      setMaintModalOpen(false);
      fetchMaintenance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setMaintSubmitting(false);
    }
  };

  const handleAssignMechanic = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/maintenance/${selectedTicket.id}/assign`, {
        mechanic_id: Number(assignMechanicId),
      });
      toast.success('Mechanic assigned');
      setAssignModalOpen(false);
      fetchMaintenance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        status: statusForm.status,
        cost: statusForm.cost ? Number(statusForm.cost) : undefined,
        create_expense: statusForm.create_expense,
      };
      await api.patch(`/maintenance/${selectedTicket.id}/status`, payload);
      toast.success(`Ticket marked as ${statusForm.status}`);
      setStatusModalOpen(false);
      fetchMaintenance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Complaint Actions
  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    try {
      setComplaintSubmitting(true);
      await api.post('/complaints', {
        tenant_id: Number(complaintForm.tenant_id),
        subject: complaintForm.subject,
        description: complaintForm.description,
      });
      toast.success('Complaint logged');
      setComplaintModalOpen(false);
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to file complaint');
    } finally {
      setComplaintSubmitting(false);
    }
  };

  const handleRespondComplaint = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/complaints/${selectedComplaint.id}/status`, responseForm);
      toast.success('Response sent');
      setRespondModalOpen(false);
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send response');
    }
  };

  // Notice Actions
  const handleCreateNotice = async (e) => {
    e.preventDefault();
    try {
      setNoticeSubmitting(true);
      const payload = {
        building_id: noticeForm.building_id === 'all' ? null : Number(noticeForm.building_id),
        title: noticeForm.title,
        body: noticeForm.body,
        is_pinned: noticeForm.is_pinned,
        publish_on: noticeForm.publish_on,
        expires_on: noticeForm.expires_on || null,
      };
      await api.post('/notices', payload);
      toast.success('Notice published');
      setNoticeModalOpen(false);
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post notice');
    } finally {
      setNoticeSubmitting(false);
    }
  };

  const handleDeleteNotice = (id) => {
    setDeleteConfirmTarget({ type: 'notice', id });
  };

  // Mechanic Actions
  const handleCreateMechanic = async (e) => {
    e.preventDefault();
    try {
      setMechSubmitting(true);
      await api.post('/mechanics', mechForm);
      toast.success('Mechanic registered');
      setMechModalOpen(false);
      fetchCommonData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add mechanic');
    } finally {
      setMechSubmitting(false);
    }
  };

  const handleDeleteMechanic = (id) => {
    setDeleteConfirmTarget({ type: 'mechanic', id });
  };

  const confirmDeleteTarget = async () => {
    if (!deleteConfirmTarget) return;
    setDeletingTarget(true);
    try {
      if (deleteConfirmTarget.type === 'notice') {
        await api.delete(`/notices/${deleteConfirmTarget.id}`);
        toast.success('Notice deleted');
        fetchNotices();
      } else {
        await api.delete(`/mechanics/${deleteConfirmTarget.id}`);
        toast.success('Mechanic removed');
        fetchCommonData();
      }
      setDeleteConfirmTarget(null);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (deleteConfirmTarget.type === 'notice'
            ? 'Failed to delete notice'
            : 'Cannot delete mechanic')
      );
    } finally {
      setDeletingTarget(false);
    }
  };

  const openMaintCount = maintenance.filter(
    (t) => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(String(t.status || '').toUpperCase())
  ).length;
  const inProgressMaintCount = maintenance.filter(
    (t) => String(t.status || '').toUpperCase() === 'IN_PROGRESS'
  ).length;
  const resolvedMaintCount = maintenance.filter((t) =>
    ['RESOLVED', 'CLOSED'].includes(String(t.status || '').toUpperCase())
  ).length;
  const maintSpend = maintenance.reduce((sum, t) => sum + (Number(t.cost) || 0), 0);

  const filteredMaintenance = maintenance.filter((t) => {
    const q = maintSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(t.title || '').toLowerCase().includes(q) ||
      String(t.building_name || '').toLowerCase().includes(q) ||
      String(t.unit_no || '').toLowerCase().includes(q) ||
      String(t.mechanic_name || '').toLowerCase().includes(q) ||
      `mnt-${String(t.id).padStart(4, '0')}`.includes(q);
    const matchesStatus =
      maintStatusFilter === 'ALL' ||
      String(t.status || '').toUpperCase() === maintStatusFilter;
    const matchesBuilding =
      maintBuildingFilter === 'ALL' ||
      String(t.building_id) === maintBuildingFilter;
    return matchesSearch && matchesStatus && matchesBuilding;
  });

  const userInitials = String(user?.name || 'OP')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-5">
      {activeTab === 'maintenance' && canMaint && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            label={isBn ? 'চলমান মেরামত' : 'Open Repairs'}
            value={openMaintCount}
            subtitle={
              isBn
                ? `${maintenance.filter((t) => ['URGENT', 'EMERGENCY'].includes(String(t.priority || '').toUpperCase())).length}টি জরুরি · ${inProgressMaintCount}টি চলছে`
                : `${maintenance.filter((t) => ['URGENT', 'EMERGENCY'].includes(String(t.priority || '').toUpperCase())).length} urgent · ${inProgressMaintCount} in progress`
            }
            icon={Wrench}
            accent="blue"
            highlight
          />
          <KpiCard
            label={isBn ? 'কাজ চলছে' : 'In Progress'}
            value={inProgressMaintCount}
            subtitle={isBn ? 'মিস্ত্রি কাজ করছেন' : 'Assigned to technicians'}
            icon={Clock}
            accent="amber"
          />
          <KpiCard
            label={isBn ? 'সমাধান হয়েছে' : 'Resolved'}
            value={resolvedMaintCount}
            subtitle={isBn ? 'সম্পন্ন কাজ' : 'Completed requests'}
            icon={CheckCircle2}
            accent="emerald"
          />
          <KpiCard
            label={isBn ? 'মেরামত খরচ' : 'Repair Spend'}
            value={formatMoney(maintSpend)}
            subtitle={isBn ? 'খরচের হিসাবে যুক্ত' : 'Linked to expenses'}
            icon={Receipt}
            accent="teal"
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="bg-white border border-[#E2E8F0] p-1 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap sm:inline-flex w-full sm:w-auto gap-1 h-auto">
          {canMaint && (
            <TabsTrigger
              value="maintenance"
              className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5 h-8"
            >
              <Wrench className="h-3.5 w-3.5" /> {isBn ? 'মেরামত' : 'Repairs'}
            </TabsTrigger>
          )}
          {canComplaint && (
            <TabsTrigger
              value="complaints"
              className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5 h-8"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" /> {isBn ? 'অভিযোগ' : 'Complaints'}
            </TabsTrigger>
          )}
          {canNotice && (
            <TabsTrigger
              value="notices"
              className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5 h-8"
            >
              <Bell className="h-3.5 w-3.5" /> {isBn ? 'নোটিশ বোর্ড' : 'Notices'}
            </TabsTrigger>
          )}
          {canMechanics && (
            <TabsTrigger
              value="mechanics"
              className="gap-1.5 text-[13px] font-semibold data-[state=active]:bg-[#123B36] data-[state=active]:text-white rounded-lg px-3.5 h-8"
            >
              <Users className="h-3.5 w-3.5" /> {isBn ? 'মিস্ত্রি তালিকা' : 'Mechanics'}
            </TabsTrigger>
          )}
        </TabsList>

        {/* TAB 1: MAINTENANCE */}
        <TabsContent value="maintenance" className="space-y-4">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <DataTableShell
              primaryAction={{
                label: 'New Work Order',
                icon: PlusCircle,
                onClick: () => {
                  setMaintForm({
                    building_id: buildings[0]?.id ? String(buildings[0].id) : '',
                    unit_id: '',
                    title: '',
                    description: '',
                    category: 'Plumbing',
                    priority: 'MEDIUM',
                  });
                  setMaintModalOpen(true);
                },
              }}
              secondaryActions={[
                {
                  label: 'Refresh',
                  icon: RefreshCw,
                  onClick: fetchMaintenance,
                },
              ]}
              searchValue={maintSearch}
              onSearchChange={setMaintSearch}
              searchPlaceholder="Search by issue, ticket ID, building or mechanic..."
              filters={
                <>
                  <select
                    value={maintStatusFilter}
                    onChange={(e) => setMaintStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                  >
                    <option value="ALL">All statuses</option>
                    <option value="OPEN">Open</option>
                    <option value="ASSIGNED">Assigned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>

                  {!canUseBuildingScope && (
                    <select
                      value={maintBuildingFilter}
                      onChange={(e) => setMaintBuildingFilter(e.target.value)}
                      className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                    >
                      <option value="ALL">All buildings</option>
                      {buildings.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {formatEntityId('building', b.id)} · {b.name}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              }
              columns={[
                { key: 'id', label: 'TICKET ID' },
                { key: 'issue', label: 'ISSUE & UNIT' },
                { key: 'category', label: 'CATEGORY' },
                { key: 'priority', label: 'PRIORITY' },
                { key: 'mechanic', label: 'MECHANIC' },
                { key: 'cost', label: 'COST', align: 'right' },
                { key: 'status', label: 'STATUS' },
                { key: 'actions', label: 'ACTIONS', align: 'right' },
              ]}
              isEmpty={!loadingMaint && filteredMaintenance.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No work orders found</p>
                  <p className="text-[11px] text-[#475569] mt-1">
                    Click &quot;New work order&quot; to log a maintenance request.
                  </p>
                </div>
              }
              pagination={{
                from: filteredMaintenance.length === 0 ? 0 : 1,
                to: filteredMaintenance.length,
                total: filteredMaintenance.length,
                page: 1,
                totalPages: 1,
                onPageChange: () => {},
              }}
            >
              {loadingMaint ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-[#475569]">
                    Loading work orders...
                  </td>
                </tr>
              ) : (
                filteredMaintenance.map((ticket) => {
                  const ticketCode = `MNT-${String(ticket.id).padStart(4, '0')}`;
                  const prio = String(ticket.priority || 'NORMAL').toUpperCase();
                  const prioStatus =
                    prio === 'URGENT' || prio === 'EMERGENCY'
                      ? 'EMERGENCY'
                      : prio === 'HIGH'
                        ? 'HIGH'
                        : 'NORMAL';
                  const prioLabel =
                    prio === 'URGENT' || prio === 'EMERGENCY'
                      ? 'Emergency'
                      : prio === 'HIGH'
                        ? 'High'
                        : 'Normal';

                  const isResolved = String(ticket.status || '').toUpperCase() === 'RESOLVED';

                  return (
                    <tr key={ticket.id} className="hover:bg-[#F8FAFC] transition-colors text-[13.5px]">
                      <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                        {ticketCode}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          {ticket.photo_url && (
                            <a
                              href={getDocumentUrl(ticket.photo_url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={isBn ? 'মেরামতের ছবি দেখুন' : 'Open repair photo'}
                              className="h-9 w-9 rounded-lg overflow-hidden border border-[#E2E8F0] shrink-0 hover:opacity-90 transition-opacity"
                            >
                              <img
                                src={getDocumentUrl(ticket.photo_url)}
                                alt={ticket.title}
                                className="h-full w-full object-cover"
                              />
                            </a>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F172A] leading-snug">{ticket.title}</div>
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748B] mt-0.5">
                              <span>
                                {ticket.building_name}{' '}
                                {ticket.unit_no ? `· ${isBn ? 'ফ্ল্যাট' : 'Flat'} ${ticket.unit_no}` : `· ${isBn ? 'কমন এরিয়া' : 'Common Area'}`}
                              </span>
                              {ticket.photo_url && (
                                <a
                                  href={getDocumentUrl(ticket.photo_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F766E] hover:underline"
                                >
                                  <ImageIcon className="h-3 w-3" /> {isBn ? 'ছবি' : 'Photo'}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#475569] whitespace-nowrap">{ticket.category}</td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={prioStatus} label={prioLabel} />
                      </td>
                      <td className="px-5 py-3.5 text-[#0F172A] whitespace-nowrap">
                        {ticket.mechanic_name || (
                          <span className="text-[#94A3B8]">{isBn ? 'দেওয়া হয়নি' : 'Unassigned'}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {ticket.cost ? formatMoney(ticket.cost) : '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={ticket.status || 'OPEN'} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!ticket.mechanic_id && ticket.status !== 'CLOSED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicket(ticket);
                                setAssignMechanicId(mechanics[0]?.id ? String(mechanics[0].id) : '');
                                setAssignModalOpen(true);
                              }}
                              className="h-8 px-2.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[12px] font-semibold text-amber-800 whitespace-nowrap transition-colors"
                            >
                              {isBn ? 'মিস্ত্রি দিন' : 'Assign'}
                            </button>
                          )}
                          {ticket.status !== 'CLOSED' && ticket.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicket(ticket);
                                const nextStatus =
                                  ticket.status === 'OPEN'
                                    ? 'IN_PROGRESS'
                                    : ticket.status === 'ASSIGNED'
                                      ? 'IN_PROGRESS'
                                      : ticket.status === 'IN_PROGRESS'
                                        ? 'RESOLVED'
                                        : 'CLOSED';
                                setStatusForm({
                                  status: nextStatus,
                                  cost: ticket.cost || '',
                                  create_expense: true,
                                });
                                setStatusModalOpen(true);
                              }}
                              className={`h-8 px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap inline-flex items-center justify-center transition-colors ${
                                isResolved
                                  ? 'border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                                  : 'bg-[#123B36] hover:bg-[#194E47] text-white'
                              }`}
                            >
                              {isResolved
                                ? isBn
                                  ? 'বন্ধ করুন'
                                  : 'Close'
                                : isBn
                                  ? 'আপডেট'
                                  : 'Update'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </DataTableShell>
          </div>

          {/* Mobile Work-Order Cards */}
          <div className="md:hidden space-y-3">
            <div className="bg-white rounded-[10px] border border-[#E5E7EB] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#0F172A]">Work orders</span>
                <Button
                  size="sm"
                  onClick={() => {
                    setMaintForm({
                      building_id: buildings[0]?.id ? String(buildings[0].id) : '',
                      unit_id: '',
                      title: '',
                      description: '',
                      category: 'Plumbing',
                      priority: 'MEDIUM',
                    });
                    setMaintModalOpen(true);
                  }}
                  className="h-8 text-xs gap-1 bg-[#0E2620] hover:bg-[#173B32] text-white"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> New
                </Button>
              </div>
              <Input
                value={maintSearch}
                onChange={(e) => setMaintSearch(e.target.value)}
                placeholder="Search tickets, building, mechanic..."
                className="h-9 text-xs border-[#E5E7EB]"
              />
            </div>

            {loadingMaint ? (
              <div className="bg-white rounded-[10px] border border-[#E5E7EB] p-6 text-center text-xs text-[#475569]">
                Loading work orders...
              </div>
            ) : filteredMaintenance.length === 0 ? (
              <div className="bg-white rounded-[10px] border border-[#E5E7EB] p-6 text-center text-xs text-[#475569]">
                No work orders found.
              </div>
            ) : (
              filteredMaintenance.map((ticket) => {
                const ticketCode = `MNT-${String(ticket.id).padStart(4, '0')}`;
                const mechPhone =
                  ticket.mechanic_phone ||
                  mechanics.find((m) => String(m.id) === String(ticket.mechanic_id))?.phone;
                const prio = String(ticket.priority || 'NORMAL').toUpperCase();
                const prioStatus =
                  prio === 'URGENT' || prio === 'EMERGENCY'
                    ? 'EMERGENCY'
                    : prio === 'HIGH'
                      ? 'HIGH'
                      : 'NORMAL';
                const prioLabel =
                  prio === 'URGENT' || prio === 'EMERGENCY'
                    ? 'Emergency'
                    : prio === 'HIGH'
                      ? 'High'
                      : 'Normal';

                return (
                  <div
                    key={ticket.id}
                    className="bg-white rounded-[10px] border border-[#E5E7EB] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10.5px] font-mono font-semibold text-[#475569]">
                          {ticketCode} · {ticket.category}
                        </span>
                        <h4 className="text-[13.5px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                          {ticket.title}
                        </h4>
                        <p className="text-[11.5px] text-[#475569] mt-0.5">
                          {ticket.building_name}{' '}
                          {ticket.unit_no ? `#${ticket.unit_no}` : '· Common Area'}
                        </p>
                      </div>
                      <StatusBadge status={ticket.status || 'OPEN'} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px]">
                      <StatusBadge status={prioStatus} label={prioLabel} />
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {ticket.cost ? formatMoney(ticket.cost) : 'No cost logged'}
                      </span>
                    </div>

                    {ticket.photo_url && (
                      <a
                        href={getDocumentUrl(ticket.photo_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-2 hover:bg-[#F3F4F6]/40 transition-colors"
                      >
                        <img
                          src={getDocumentUrl(ticket.photo_url)}
                          alt={ticket.title}
                          className="h-10 w-10 rounded-md object-cover border border-[#E5E7EB] shrink-0"
                        />
                        <span className="text-[11.5px] font-semibold text-[#0F766E] inline-flex items-center gap-1">
                          <ImageIcon className="h-3.5 w-3.5" /> View Uploaded Repair Photo
                        </span>
                      </a>
                    )}

                    <div className="flex items-center justify-between text-[11.5px] pt-2 border-t border-[#E5E7EB]">
                      <span className="text-[#475569]">
                        Mechanic:{' '}
                        <strong className="text-[#0F172A]">
                          {ticket.mechanic_name || 'Unassigned'}
                        </strong>
                      </span>
                      {mechPhone && (
                        <a
                          href={`tel:${mechPhone}`}
                          className="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] text-[#0F172A] px-2.5 py-1 font-semibold text-[11px]"
                        >
                          <Phone className="h-3 w-3" /> Call
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {!ticket.mechanic_id && ticket.status !== 'CLOSED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-9 text-xs border-[#E5E7EB] text-[#334155]"
                          onClick={() => {
                            setSelectedTicket(ticket);
                            setAssignMechanicId(mechanics[0]?.id ? String(mechanics[0].id) : '');
                            setAssignModalOpen(true);
                          }}
                        >
                          Assign Mechanic
                        </Button>
                      )}
                      {ticket.status !== 'CLOSED' && ticket.status !== 'CANCELLED' && (
                        <Button
                          size="sm"
                          className="flex-1 h-9 text-xs bg-[#0E2620] hover:bg-[#173B32] text-white"
                          onClick={() => {
                            setSelectedTicket(ticket);
                            const nextStatus =
                              ticket.status === 'OPEN'
                                ? 'IN_PROGRESS'
                                : ticket.status === 'ASSIGNED'
                                  ? 'IN_PROGRESS'
                                  : ticket.status === 'IN_PROGRESS'
                                    ? 'RESOLVED'
                                    : 'CLOSED';
                            setStatusForm({
                              status: nextStatus,
                              cost: ticket.cost || '',
                              create_expense: true,
                            });
                            setStatusModalOpen(true);
                          }}
                        >
                          Update Repair Status
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* TAB 2: COMPLAINTS */}
        <TabsContent value="complaints" className="space-y-4">
          {(() => {
            const q = complaintSearch.trim().toLowerCase();
            const filteredComplaints = complaints.filter((c) => {
              const matchesSearch =
                !q ||
                String(c.subject || '').toLowerCase().includes(q) ||
                String(c.description || '').toLowerCase().includes(q) ||
                String(c.tenant_name || '').toLowerCase().includes(q);
              const matchesStatus =
                complaintStatusFilter === 'ALL' ||
                String(c.status || '').toUpperCase() === complaintStatusFilter;
              return matchesSearch && matchesStatus;
            });

            return (
              <DataTableShell
                primaryAction={{
                  label: 'Log Complaint',
                  icon: PlusCircle,
                  onClick: () => {
                    setComplaintForm({
                      tenant_id: tenants[0]?.id ? String(tenants[0].id) : '',
                      subject: '',
                      description: '',
                    });
                    setComplaintModalOpen(true);
                  },
                }}
                secondaryActions={[
                  {
                    label: 'Refresh',
                    icon: RefreshCw,
                    onClick: fetchComplaints,
                  },
                ]}
                searchValue={complaintSearch}
                onSearchChange={setComplaintSearch}
                searchPlaceholder="Search subject, details or tenant..."
                filters={
                  <select
                    value={complaintStatusFilter}
                    onChange={(e) => setComplaintStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                  >
                    <option value="ALL">All statuses</option>
                    <option value="OPEN">Open</option>
                    <option value="IN_REVIEW">Under Review</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                }
                columns={[
                  { key: 'case', label: 'CASE ID' },
                  { key: 'tenant', label: 'RESIDENT' },
                  { key: 'subject', label: 'SUBJECT & DETAILS' },
                  { key: 'filed', label: 'FILED ON' },
                  { key: 'status', label: 'STATUS' },
                  { key: 'actions', label: 'ACTIONS', align: 'right' },
                ]}
                isEmpty={!loadingComplaints && filteredComplaints.length === 0}
                emptyState={
                  <div className="py-6">
                    <p className="font-semibold text-[#0F172A]">No complaints found</p>
                    <p className="text-[11px] text-[#475569] mt-1">
                      Resident complaints will appear here for review and response.
                    </p>
                  </div>
                }
                pagination={{
                  from: filteredComplaints.length === 0 ? 0 : 1,
                  to: filteredComplaints.length,
                  total: filteredComplaints.length,
                  page: 1,
                  totalPages: 1,
                  onPageChange: () => {},
                }}
              >
                {loadingComplaints ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-[#475569]">
                      Loading complaints...
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((c) => {
                    const isOpen = c.status !== 'RESOLVED' && c.status !== 'REJECTED';
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setViewingComplaint(c)}
                        className="hover:bg-[#F8FAFC] transition-colors cursor-pointer text-[13.5px]"
                      >
                        <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                          CMP-{String(c.id).padStart(4, '0')}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="font-semibold text-[#0F172A]">{c.tenant_name}</div>
                          <div className="text-[12px] text-[#64748B] tabular-nums">{c.tenant_phone}</div>
                        </td>
                        <td className="px-5 py-3.5 max-w-md">
                          <div className="font-semibold text-[#0F172A]">{c.subject}</div>
                          <div className="text-[12.5px] text-[#475569] line-clamp-2 mt-0.5 leading-snug">
                            {c.description}
                          </div>
                          {c.response && (
                            <div className="text-[12px] text-emerald-700 mt-1 line-clamp-1 font-medium">
                              {isBn ? 'উত্তর:' : 'Reply:'} {c.response}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-[12.5px] text-[#64748B] tabular-nums whitespace-nowrap">
                          {formatDate(c.created_at)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td
                          className="px-5 py-3.5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isOpen ? (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold whitespace-nowrap transition-colors"
                                onClick={() => {
                                  setSelectedComplaint(c);
                                  setResponseForm({ status: 'RESOLVED', response: '' });
                                  setRespondModalOpen(true);
                                }}
                              >
                                <Send className="h-3.5 w-3.5" /> {isBn ? 'উত্তর দিন' : 'Respond'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[12.5px] font-semibold text-[#334155] whitespace-nowrap transition-colors"
                                onClick={() => setViewingComplaint(c)}
                              >
                                {isBn ? 'বিস্তারিত' : 'View'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </DataTableShell>
            );
          })()}
        </TabsContent>

        {/* TAB 3: NOTICES */}
        <TabsContent value="notices" className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
                {isBn ? 'নোটিশ বোর্ড' : 'Notice Board'}
              </h3>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#F1F5F9] text-[#475569] tabular-nums">
                {notices.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchNotices}
                className="h-9 rounded-xl gap-1.5 border-[#E2E8F0] text-[#334155]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'রিফ্রেশ' : 'Refresh'}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setNoticeForm({
                    building_id: 'all',
                    title: '',
                    body: '',
                    is_pinned: false,
                    publish_on: getTodayDhaka(),
                    expires_on: '',
                  });
                  setNoticeModalOpen(true);
                }}
                className="h-9 rounded-xl gap-1.5 bg-[#123B36] hover:bg-[#194E47] text-white"
              >
                <PlusCircle className="h-3.5 w-3.5" /> {isBn ? 'নতুন নোটিশ' : 'Post Notice'}
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {loadingNotices ? (
              <div className="col-span-full bg-white rounded-2xl border border-[#E2E8F0] text-center py-10 text-[13.5px] text-[#64748B]">
                {isBn ? 'নোটিশ লোড হচ্ছে...' : 'Loading notices...'}
              </div>
            ) : notices.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-[#E2E8F0] text-center py-12 text-[13.5px] text-[#64748B]">
                {isBn ? 'কোনো নোটিশ প্রকাশ করা হয়নি।' : 'No announcements published yet.'}
              </div>
            ) : (
              notices.map((n) => (
                <div
                  key={n.id}
                  onClick={() => setViewingNotice(n)}
                  className={`bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#CBD5E1] hover:shadow-md p-5 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                    n.is_pinned ? 'border-l-4 border-l-[#0F766E]' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#334155] text-[11.5px] font-semibold">
                          {n.building_name ? n.building_name : isBn ? 'সব ভবন' : 'All Buildings'}
                        </span>
                        {n.is_pinned && (
                          <StatusBadge status="ACTIVE" label={isBn ? 'পিন করা' : 'Pinned'} />
                        )}
                      </div>
                      <button
                        type="button"
                        className="h-7 w-7 rounded-lg border border-[#E2E8F0] hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center text-[#64748B] hover:text-rose-600 shrink-0 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotice(n.id);
                        }}
                        title={isBn ? 'নোটিশ ডিলিট করুন' : 'Delete notice'}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h4 className="font-bold font-display text-[15px] text-[#0F172A] leading-snug">
                      {n.title}
                    </h4>
                    <p className="text-[13px] text-[#475569] leading-relaxed line-clamp-3 whitespace-pre-line">
                      {n.body}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12px] text-[#64748B]">
                    <span>
                      {formatDate(n.publish_on)}
                      {n.expires_on ? ` · ${isBn ? 'শেষ:' : 'Ends'} ${formatDate(n.expires_on)}` : ''}
                    </span>
                    <span className="font-semibold text-[#0F766E]">
                      {isBn ? 'পড়ুন →' : 'Read →'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 4: MECHANICS */}
        <TabsContent value="mechanics" className="space-y-4">
          {(() => {
            const q = mechSearch.trim().toLowerCase();
            const filteredMechs = mechanics.filter(
              (m) =>
                !q ||
                formatEntityId('mechanic', m.id).toLowerCase().includes(q) ||
                String(m.name || '').toLowerCase().includes(q) ||
                String(m.skill || '').toLowerCase().includes(q) ||
                String(m.phone || '').toLowerCase().includes(q)
            );
            return (
              <DataTableShell
                primaryAction={{
                  label: 'Add Mechanic',
                  icon: PlusCircle,
                  onClick: () => {
                    setMechForm({
                      name: '',
                      skill: '',
                      phone: '',
                      address: '',
                      is_active: true,
                    });
                    setMechModalOpen(true);
                  },
                }}
                secondaryActions={[
                  {
                    label: 'Refresh',
                    icon: RefreshCw,
                    onClick: fetchCommonData,
                  },
                ]}
                searchValue={mechSearch}
                onSearchChange={setMechSearch}
                searchPlaceholder="Search name, trade or phone..."
                columns={[
                  { key: 'id', label: 'MEC ID' },
                  { key: 'name', label: 'TECHNICIAN' },
                  { key: 'skill', label: 'TRADE / SPECIALTY' },
                  { key: 'phone', label: 'PHONE' },
                  { key: 'address', label: 'WORKSHOP / ADDRESS' },
                  { key: 'tasks', label: 'ACTIVE TASKS' },
                  { key: 'actions', label: 'ACTIONS', align: 'right' },
                ]}
                isEmpty={filteredMechs.length === 0}
                emptyState={
                  <div className="py-6">
                    <p className="font-semibold text-[#0F172A]">No technicians found</p>
                    <p className="text-[11px] text-[#475569] mt-1">
                      Click &quot;Add mechanic&quot; to register a service technician.
                    </p>
                  </div>
                }
                pagination={{
                  from: filteredMechs.length === 0 ? 0 : 1,
                  to: filteredMechs.length,
                  total: filteredMechs.length,
                  page: 1,
                  totalPages: 1,
                  onPageChange: () => {},
                }}
              >
                {filteredMechs.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {formatEntityId('mechanic', m.id)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">{m.name}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-medium text-[#334155]">
                        {m.skill}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <a
                        href={`tel:${m.phone}`}
                        className="inline-flex items-center gap-1 text-[#0F172A] font-medium tabular-nums hover:underline"
                      >
                        <Phone className="h-3 w-3" /> {m.phone}
                      </a>
                    </td>
                    <td className="px-5 py-3.5 text-[#475569]">{m.address || '—'}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={Number(m.active_tasks_count) > 0 ? 'PENDING' : 'ACTIVE'}
                        label={`${m.active_tasks_count || 0} active`}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteMechanic(m.id)}
                        title="Delete mechanic"
                        className="h-7 w-7 rounded-md border border-[#FECACA] bg-white hover:bg-[#FEF2F2] inline-flex items-center justify-center text-[#D63333] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </DataTableShell>
            );
          })()}
        </TabsContent>
      </Tabs>

      {/* NEW MAINTENANCE MODAL */}
      <Dialog open={maintModalOpen} onOpenChange={setMaintModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="flex items-center gap-2 text-[16px] font-bold text-[#0F172A]">
              <Wrench className="h-4 w-4 text-[#0F766E]" /> Open Maintenance Request
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Log a repair request for a building common area or apartment unit.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateMaintenance}>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Building</Label>
                <Select
                  value={maintForm.building_id}
                  onValueChange={(val) => setMaintForm({ ...maintForm, building_id: val })}
                  required
                >
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue placeholder="Select building" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Category</Label>
                  <Input
                    className="border-[#E5E7EB]"
                    value={maintForm.category}
                    placeholder="e.g. Plumbing, Electrical"
                    onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Priority</Label>
                  <Select
                    value={maintForm.priority}
                    onValueChange={(val) => setMaintForm({ ...maintForm, priority: val })}
                  >
                    <SelectTrigger className="border-[#E5E7EB]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Normal</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Ticket Title</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="Brief summary of issue"
                  value={maintForm.title}
                  onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Detailed Description</Label>
                <Input
                  className="border-[#E5E7EB]"
                  placeholder="Describe fault, location, or symptoms"
                  value={maintForm.description}
                  onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setMaintModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={maintSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
              >
                {maintSubmitting ? 'Submitting...' : 'Create Ticket'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ASSIGN MECHANIC MODAL */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-w-sm p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Assign Technician
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {selectedTicket ? formatEntityId('maintenance', selectedTicket.id) : '—'} · {selectedTicket?.title}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignMechanic}>
            <div className="px-6 py-4 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Select Mechanic</Label>
                <Select value={assignMechanicId} onValueChange={setAssignMechanicId} required>
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue placeholder="Choose mechanic" />
                  </SelectTrigger>
                  <SelectContent>
                    {mechanics.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {formatEntityId('mechanic', m.id)} · {m.name} ({m.skill})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setAssignModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0E2620] hover:bg-[#173B32] text-white">
                Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* UPDATE STATUS MODAL */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-sm p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Update Repair Status
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {selectedTicket ? formatEntityId('maintenance', selectedTicket.id) : '—'} · {selectedTicket?.title}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateStatus}>
            <div className="px-6 py-4 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">New Status</Label>
                <Select
                  value={statusForm.status}
                  onValueChange={(val) => setStatusForm({ ...statusForm, status: val })}
                >
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Cost Incurred (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="border-[#E5E7EB]"
                  value={statusForm.cost}
                  onChange={(e) => setStatusForm({ ...statusForm, cost: e.target.value })}
                />
              </div>

              {statusForm.status === 'RESOLVED' && Number(statusForm.cost) > 0 && (
                <div className="flex items-center justify-between p-3 border border-[#E5E7EB] bg-[#F9FAFB] rounded-lg text-xs">
                  <div>
                    <p className="font-semibold text-[#0F172A]">Auto-Record Expense</p>
                    <p className="text-[11px] text-[#475569]">Add repair cost to property expenses</p>
                  </div>
                  <Switch
                    checked={statusForm.create_expense}
                    onCheckedChange={(checked) => setStatusForm({ ...statusForm, create_expense: checked })}
                  />
                </div>
              )}
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setStatusModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0E2620] hover:bg-[#173B32] text-white">
                Confirm Update
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE COMPLAINT MODAL */}
      <Dialog open={complaintModalOpen} onOpenChange={setComplaintModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="flex items-center gap-2 text-[16px] font-bold text-[#0F172A]">
              <MessageSquareWarning className="h-4 w-4 text-[#D97706]" /> Log Resident Complaint
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Record a tenant complaint for tracking and resolution.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateComplaint}>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Tenant</Label>
                <Select
                  value={complaintForm.tenant_id}
                  onValueChange={(val) => setComplaintForm({ ...complaintForm, tenant_id: val })}
                  required
                >
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue placeholder="Select tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => (
                      <SelectItem key={t.tenant_id} value={String(t.tenant_id)}>
                        {formatEntityId('tenant', t.tenant_id)} · {t.full_name}
                        {t.unit_no
                          ? ` — Unit ${t.unit_no}${t.building_name ? ` (${t.building_name})` : ''}`
                          : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Subject</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="Brief summary of grievance"
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Description</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="Full details of complaint"
                  value={complaintForm.description}
                  onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setComplaintModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={complaintSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
              >
                Log Complaint
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* RESPOND COMPLAINT MODAL */}
      <Dialog open={respondModalOpen} onOpenChange={setRespondModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Respond to Complaint
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {selectedComplaint ? `${formatEntityId('complaint', selectedComplaint.id)} · ` : ''}{selectedComplaint?.subject}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRespondComplaint}>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Status</Label>
                <Select
                  value={responseForm.status}
                  onValueChange={(val) => setResponseForm({ ...responseForm, status: val })}
                >
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN_REVIEW">Under Review</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Official Response</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="Enter resolution notes or explanation"
                  value={responseForm.response}
                  onChange={(e) => setResponseForm({ ...responseForm, response: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setRespondModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0E2620] hover:bg-[#173B32] text-white">
                Submit Response
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* POST NOTICE MODAL */}
      <Dialog open={noticeModalOpen} onOpenChange={setNoticeModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="flex items-center gap-2 text-[16px] font-bold text-[#0F172A]">
              <Bell className="h-4 w-4 text-[#0F766E]" /> Broadcast Notice
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Publish an announcement to one or all buildings.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateNotice}>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Target Building</Label>
                <Select
                  value={noticeForm.building_id}
                  onValueChange={(val) => setNoticeForm({ ...noticeForm, building_id: val })}
                >
                  <SelectTrigger className="border-[#E5E7EB]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Buildings</SelectItem>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Notice Title</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="e.g. Water Tank Maintenance, Rent Reminder"
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Notice Message</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="Full announcement body"
                  value={noticeForm.body}
                  onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Publish Date</Label>
                  <Input
                    type="date"
                    className="border-[#E5E7EB]"
                    value={noticeForm.publish_on}
                    onChange={(e) => setNoticeForm({ ...noticeForm, publish_on: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Expiration Date</Label>
                  <Input
                    type="date"
                    className="border-[#E5E7EB]"
                    value={noticeForm.expires_on}
                    onChange={(e) => setNoticeForm({ ...noticeForm, expires_on: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 border border-[#E5E7EB] bg-[#F9FAFB] rounded-lg">
                <div>
                  <p className="font-semibold text-[#0F172A]">Pin Notice</p>
                  <p className="text-[11px] text-[#475569]">Keep at the top of notice boards</p>
                </div>
                <Switch
                  checked={noticeForm.is_pinned}
                  onCheckedChange={(checked) => setNoticeForm({ ...noticeForm, is_pinned: checked })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setNoticeModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={noticeSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
              >
                Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADD MECHANIC MODAL */}
      <Dialog open={mechModalOpen} onOpenChange={setMechModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="flex items-center gap-2 text-[16px] font-bold text-[#0F172A]">
              <Users className="h-4 w-4 text-[#0F766E]" /> Register Technician
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Add a mechanic or vendor for quick maintenance assignment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateMechanic}>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Full Name</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="e.g. Md. Sumon"
                  value={mechForm.name}
                  onChange={(e) => setMechForm({ ...mechForm, name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Skill / Trade</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="e.g. Electrician, Lift Technician, Painter"
                  value={mechForm.skill}
                  onChange={(e) => setMechForm({ ...mechForm, skill: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Phone Number</Label>
                <Input
                  required
                  className="border-[#E5E7EB]"
                  placeholder="01XXXXXXXXX"
                  value={mechForm.phone}
                  onChange={(e) => setMechForm({ ...mechForm, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Workshop Address / Notes</Label>
                <Input
                  className="border-[#E5E7EB]"
                  placeholder="Address or workshop location"
                  value={mechForm.address}
                  onChange={(e) => setMechForm({ ...mechForm, address: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5E7EB] text-[#334155]"
                onClick={() => setMechModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={mechSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
              >
                Save Mechanic
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteConfirmTarget}
        onOpenChange={(open) => !open && setDeleteConfirmTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteConfirmTarget?.type === 'notice'
                ? 'Delete Notice?'
                : 'Delete Mechanic Profile?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteConfirmTarget?.type === 'notice'
                ? 'Are you sure you want to permanently remove this announcement from the notice board?'
                : 'Are you sure you want to delete this mechanic profile? Mechanics assigned to active repairs cannot be removed.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingTarget}>
              {isBn ? 'বাতিল' : 'Cancel'}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteTarget}
              disabled={deletingTarget}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingTarget
                ? isBn
                  ? 'ডিলিট হচ্ছে...'
                  : 'Deleting...'
                : isBn
                  ? 'ডিলিট নিশ্চিত করুন'
                  : 'Confirm Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Complaint Full Detail Reader Modal */}
      <Dialog
        open={Boolean(viewingComplaint)}
        onOpenChange={(open) => !open && setViewingComplaint(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[12px] font-semibold text-[#0F766E] bg-[#F1F5F9] px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                CMP-{String(viewingComplaint?.id || 0).padStart(4, '0')}
              </span>
              {viewingComplaint && <StatusBadge status={viewingComplaint.status} />}
            </div>
            <DialogTitle className="text-[18px] font-bold font-display text-[#0F172A] pt-1">
              {viewingComplaint?.subject}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#64748B]">
              {viewingComplaint?.tenant_name}
              {viewingComplaint?.tenant_phone ? ` · ${viewingComplaint.tenant_phone}` : ''} ·{' '}
              {formatDate(viewingComplaint?.created_at)}
            </DialogDescription>
          </DialogHeader>

          {viewingComplaint && (
            <div className="space-y-4 mt-1">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5">
                <div className="text-[11.5px] font-bold uppercase tracking-wide text-[#64748B]">
                  {isBn ? 'অভিযোগের বিবরণ' : 'Complaint Details'}
                </div>
                <p className="text-[13.5px] text-[#0F172A] leading-relaxed whitespace-pre-line">
                  {viewingComplaint.description || (isBn ? 'বিস্তারিত বিবরণ নেই।' : 'No additional details provided.')}
                </p>
              </div>

              {viewingComplaint.response && (
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5">
                  <div className="text-[11.5px] font-bold uppercase tracking-wide text-emerald-700">
                    {isBn ? 'কর্তৃপক্ষের উত্তর' : 'Management Response'}
                  </div>
                  <p className="text-[13.5px] text-[#0F172A] leading-relaxed whitespace-pre-line">
                    {viewingComplaint.response}
                  </p>
                </div>
              )}

              <DialogFooter className="gap-2 pt-2">
                {viewingComplaint.tenant_phone && (
                  <Button asChild variant="outline" size="sm" className="h-9 rounded-xl gap-1.5">
                    <a href={`tel:${viewingComplaint.tenant_phone}`}>
                      <Phone className="h-3.5 w-3.5" /> {isBn ? 'কল করুন' : 'Call Tenant'}
                    </a>
                  </Button>
                )}
                {viewingComplaint.status !== 'RESOLVED' &&
                  viewingComplaint.status !== 'REJECTED' && (
                    <Button
                      size="sm"
                      className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
                      onClick={() => {
                        const target = viewingComplaint;
                        setViewingComplaint(null);
                        setSelectedComplaint(target);
                        setResponseForm({ status: 'RESOLVED', response: target.response || '' });
                        setRespondModalOpen(true);
                      }}
                    >
                      <Send className="h-3.5 w-3.5" /> {isBn ? 'উত্তর দিন' : 'Respond'}
                    </Button>
                  )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl"
                  onClick={() => setViewingComplaint(null)}
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Notice Full Detail Reader Modal */}
      <Dialog
        open={Boolean(viewingNotice)}
        onOpenChange={(open) => !open && setViewingNotice(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F1F5F9] text-[#334155] text-[12px] font-semibold">
                {viewingNotice?.building_name
                  ? viewingNotice.building_name
                  : isBn
                    ? 'সব ভবন'
                    : 'All Buildings'}
              </span>
              {viewingNotice?.is_pinned && (
                <StatusBadge status="ACTIVE" label={isBn ? 'পিন করা' : 'Pinned'} />
              )}
            </div>
            <DialogTitle className="text-[18px] font-bold font-display text-[#0F172A] pt-1">
              {viewingNotice?.title}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn ? 'প্রকাশিত:' : 'Published'} {formatDate(viewingNotice?.publish_on)}
              {viewingNotice?.expires_on
                ? ` · ${isBn ? 'মেয়াদ:' : 'Ends'} ${formatDate(viewingNotice.expires_on)}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {viewingNotice && (
            <div className="space-y-4 mt-1">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <p className="text-[13.5px] text-[#0F172A] leading-relaxed whitespace-pre-line">
                  {viewingNotice.body}
                </p>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50"
                  onClick={() => {
                    const idToDelete = viewingNotice.id;
                    setViewingNotice(null);
                    handleDeleteNotice(idToDelete);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> {isBn ? 'ডিলিট' : 'Delete'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white"
                  onClick={() => setViewingNotice(null)}
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
