import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { formatDate, formatMoney } from '@/lib/utils';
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
  RefreshCw,
  Receipt,
  Pencil,
} from 'lucide-react';

export default function OperationsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPath = () => {
    if (location.pathname.includes('/complaints')) return 'complaints';
    if (location.pathname.includes('/notices')) return 'notices';
    if (location.pathname.includes('/mechanics')) return 'mechanics';
    return 'maintenance';
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath);

  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location.pathname]);

  const handleTabChange = (val) => {
    setActiveTab(val);
    navigate(`/operations/${val}`);
  };

  // Shared data
  const [buildings, setBuildings] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [mechanics, setMechanics] = useState([]);

  // Maintenance state
  const [maintenance, setMaintenance] = useState([]);
  const [loadingMaint, setLoadingMaint] = useState(false);
  const [maintSearch, setMaintSearch] = useState('');
  const [maintStatusFilter, setMaintStatusFilter] = useState('ALL');
  const [maintBuildingFilter, setMaintBuildingFilter] = useState('ALL');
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
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    tenant_id: '',
    subject: '',
    description: '',
  });
  const [respondModalOpen, setRespondModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [responseForm, setResponseForm] = useState({
    status: 'RESOLVED',
    response: '',
  });

  // Notices state
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeSubmitting, setNoticeSubmitting] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    building_id: 'all',
    title: '',
    body: '',
    is_pinned: false,
    publish_on: new Date().toISOString().split('T')[0],
    expires_on: '',
  });

  // Mechanics state
  const [mechModalOpen, setMechModalOpen] = useState(false);
  const [mechSubmitting, setMechSubmitting] = useState(false);
  const [mechForm, setMechForm] = useState({
    name: '',
    skill: '',
    phone: '',
    address: '',
    is_active: true,
  });

  const fetchCommonData = async () => {
    try {
      const [bRes, tRes, mRes] = await Promise.all([
        api.get('/buildings?limit=100'),
        api.get('/tenants?limit=100'),
        api.get('/mechanics'),
      ]);
      setBuildings(bRes.data?.data || bRes.data || []);
      setTenants(tRes.data?.data || tRes.data || []);
      setMechanics(mRes.data?.data || mRes.data || []);
    } catch (err) {
      console.error('Failed to load operations metadata:', err);
    }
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
    fetchMaintenance();
    fetchComplaints();
    fetchNotices();
  }, []);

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

  const handleDeleteNotice = async (id) => {
    if (!confirm('Are you sure you want to delete this notice?')) return;
    try {
      await api.delete(`/notices/${id}`);
      toast.success('Notice deleted');
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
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

  const handleDeleteMechanic = async (id) => {
    if (!confirm('Delete this mechanic profile?')) return;
    try {
      await api.delete(`/mechanics/${id}`);
      toast.success('Mechanic removed');
      fetchCommonData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete mechanic');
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

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="OPEN WORK ORDERS"
          value={openMaintCount}
          subtitle={`${maintenance.filter((t) => ['URGENT', 'EMERGENCY'].includes(String(t.priority || '').toUpperCase())).length} emergency · ${inProgressMaintCount} in progress`}
          icon={Wrench}
          accent="sky"
        />
        <KpiCard
          label="IN PROGRESS"
          value={inProgressMaintCount}
          subtitle="Mechanics currently working on-site"
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label="RESOLVED"
          value={resolvedMaintCount}
          subtitle="Completed & closed tickets"
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label="MAINTENANCE SPEND"
          value={formatMoney(maintSpend)}
          subtitle="Auto-linked to property expenses"
          icon={Receipt}
          accent="purple"
        />
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="bg-white border border-[#E5EAEB] p-1 rounded-[10px] grid grid-cols-4 w-full sm:w-[500px]">
          <TabsTrigger
            value="maintenance"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <Wrench className="h-3.5 w-3.5" /> Maintenance
          </TabsTrigger>
          <TabsTrigger
            value="complaints"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <MessageSquareWarning className="h-3.5 w-3.5" /> Complaints
          </TabsTrigger>
          <TabsTrigger
            value="notices"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <Bell className="h-3.5 w-3.5" /> Notices
          </TabsTrigger>
          <TabsTrigger
            value="mechanics"
            className="gap-1.5 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
          >
            <Users className="h-3.5 w-3.5" /> Mechanics
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MAINTENANCE */}
        <TabsContent value="maintenance" className="space-y-4">
          <DataTableShell
            title="Work orders"
            subtitle="Resolving with a cost automatically creates a linked property expense"
            primaryAction={{
              label: 'New work order',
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
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>

                <select
                  value={maintBuildingFilter}
                  onChange={(e) => setMaintBuildingFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                >
                  <option value="ALL">All buildings</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))}
                </select>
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
                <p className="text-[11px] text-[#64748B] mt-1">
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
                <td colSpan={8} className="px-5 py-8 text-center text-[#64748B]">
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

                return (
                  <tr key={ticket.id} className="hover:bg-[#F8FAFB] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {ticketCode}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F172A]">{ticket.title}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {ticket.building_name}{' '}
                        {ticket.unit_no ? `#${ticket.unit_no}` : '· Common Area'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#334155]">{ticket.category}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={prioStatus} label={prioLabel} />
                    </td>
                    <td className="px-5 py-3.5 text-[#0F172A]">
                      {ticket.mechanic_name || (
                        <span className="text-[#94A3B8]">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {ticket.cost ? formatMoney(ticket.cost) : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={ticket.status || 'OPEN'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {!ticket.mechanic_id && ticket.status !== 'CLOSED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              setAssignMechanicId(mechanics[0]?.id ? String(mechanics[0].id) : '');
                              setAssignModalOpen(true);
                            }}
                            className="h-7 px-2 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[11px] font-medium text-[#334155]"
                          >
                            Assign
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
                            title="Update status"
                            className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] inline-flex items-center justify-center text-[#475569] transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </DataTableShell>
        </TabsContent>

        {/* TAB 2: COMPLAINTS */}
        <TabsContent value="complaints" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Tenant Complaints Registry</h3>
            <Button
              size="sm"
              onClick={() => {
                setComplaintForm({
                  tenant_id: tenants[0]?.id ? String(tenants[0].id) : '',
                  subject: '',
                  description: '',
                });
                setComplaintModalOpen(true);
              }}
              className="gap-1 text-xs"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Log Complaint
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {loadingComplaints ? (
              <div className="col-span-2 text-center py-10 text-xs text-muted-foreground">
                Loading complaints...
              </div>
            ) : complaints.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-xs text-muted-foreground border rounded-lg bg-card">
                No active complaints filed.
              </div>
            ) : (
              complaints.map((c) => (
                <Card key={c.id} className="border shadow-sm">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm">{c.subject}</h4>
                        <p className="text-xs text-muted-foreground">
                          From: {c.tenant_name} ({c.tenant_phone})
                        </p>
                      </div>
                      <Badge
                        variant={
                          c.status === 'RESOLVED'
                            ? 'success'
                            : c.status === 'IN_REVIEW'
                            ? 'default'
                            : c.status === 'REJECTED'
                            ? 'destructive'
                            : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {c.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="p-2.5 bg-muted/30 rounded border text-muted-foreground italic">
                      "{c.description}"
                    </p>

                    {c.response && (
                      <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-md space-y-1">
                        <div className="flex justify-between text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold">
                          <span>Management Response:</span>
                          <span>{formatDate(c.responded_at)}</span>
                        </div>
                        <p className="text-xs text-foreground">{c.response}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-[10px] text-muted-foreground">
                        Filed: {formatDate(c.created_at)}
                      </span>

                      {c.status !== 'RESOLVED' && c.status !== 'REJECTED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1"
                          onClick={() => {
                            setSelectedComplaint(c);
                            setResponseForm({ status: 'RESOLVED', response: '' });
                            setRespondModalOpen(true);
                          }}
                        >
                          <Send className="h-3 w-3" /> Respond
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 3: NOTICES */}
        <TabsContent value="notices" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Notice Board & Announcements</h3>
            <Button
              size="sm"
              onClick={() => {
                setNoticeForm({
                  building_id: 'all',
                  title: '',
                  body: '',
                  is_pinned: false,
                  publish_on: new Date().toISOString().split('T')[0],
                  expires_on: '',
                });
                setNoticeModalOpen(true);
              }}
              className="gap-1 text-xs"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Post Notice
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {loadingNotices ? (
              <div className="col-span-3 text-center py-10 text-xs text-muted-foreground">
                Loading notices...
              </div>
            ) : notices.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-xs text-muted-foreground border rounded-lg bg-card">
                No active announcements published.
              </div>
            ) : (
              notices.map((n) => (
                <Card
                  key={n.id}
                  className={`border shadow-sm relative ${
                    n.is_pinned ? 'border-primary/50 bg-primary/5' : ''
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        {n.is_pinned && (
                          <Badge variant="default" className="text-[10px] gap-1 h-5">
                            <Pin className="h-3 w-3" /> Pinned Notice
                          </Badge>
                        )}
                        <h4 className="font-semibold text-sm">{n.title}</h4>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteNotice(n.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <CardDescription className="text-xs">
                      {n.building_name ? n.building_name : 'All Buildings'} &bull; Published {formatDate(n.publish_on)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0 text-xs">
                    <p className="whitespace-pre-line text-foreground/90">{n.body}</p>
                    {n.expires_on && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Expires: {formatDate(n.expires_on)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 4: MECHANICS */}
        <TabsContent value="mechanics" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Service Technicians Directory</h3>
            <Button
              size="sm"
              onClick={() => {
                setMechForm({
                  name: '',
                  skill: '',
                  phone: '',
                  address: '',
                  is_active: true,
                });
                setMechModalOpen(true);
              }}
              className="gap-1 text-xs"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Add Mechanic
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Technician Name</TableHead>
                    <TableHead>Trade / Specialty</TableHead>
                    <TableHead>Contact Phone</TableHead>
                    <TableHead>Address / Shop</TableHead>
                    <TableHead>Active Tasks</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mechanics.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                        No service technicians registered.
                      </TableCell>
                    </TableRow>
                  ) : (
                    mechanics.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {m.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {m.skill}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono">
                          <a href={`tel:${m.phone}`} className="text-primary flex items-center gap-1 hover:underline">
                            <Phone className="h-3 w-3" /> {m.phone}
                          </a>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {m.address || '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={Number(m.active_tasks_count) > 0 ? 'destructive' : 'secondary'} className="text-[10px]">
                            {m.active_tasks_count || 0} active
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => handleDeleteMechanic(m.id)}
                            title="Delete mechanic"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* NEW MAINTENANCE MODAL */}
      <Dialog open={maintModalOpen} onOpenChange={setMaintModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" /> Open Maintenance Request
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateMaintenance} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Building</Label>
              <Select
                value={maintForm.building_id}
                onValueChange={(val) => setMaintForm({ ...maintForm, building_id: val })}
                required
              >
                <SelectTrigger>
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

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Category</Label>
                <Input
                  value={maintForm.category}
                  placeholder="e.g. Plumbing, Electrical"
                  onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <Select
                  value={maintForm.priority}
                  onValueChange={(val) => setMaintForm({ ...maintForm, priority: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Ticket Title</Label>
              <Input
                required
                placeholder="Brief summary of issue"
                value={maintForm.title}
                onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Detailed Description</Label>
              <Input
                placeholder="Describe fault, location, or symptoms"
                value={maintForm.description}
                onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={maintSubmitting}>
                {maintSubmitting ? 'Submitting...' : 'Create Ticket'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ASSIGN MECHANIC MODAL */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Assign Technician</DialogTitle>
            <DialogDescription>
              Assign service technician to ticket #{selectedTicket?.id} ({selectedTicket?.title})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignMechanic} className="space-y-3">
            <div className="space-y-1">
              <Label>Select Mechanic</Label>
              <Select value={assignMechanicId} onValueChange={setAssignMechanicId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Choose mechanic" />
                </SelectTrigger>
                <SelectContent>
                  {mechanics.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.name} ({m.skill})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Assign</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* UPDATE STATUS MODAL */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Advance Ticket Status</DialogTitle>
            <DialogDescription>
              Update lifecycle progress for #{selectedTicket?.id} ({selectedTicket?.title})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateStatus} className="space-y-3">
            <div className="space-y-1">
              <Label>New Status</Label>
              <Select
                value={statusForm.status}
                onValueChange={(val) => setStatusForm({ ...statusForm, status: val })}
              >
                <SelectTrigger>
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

            <div className="space-y-1">
              <Label>Cost Incurred (৳)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={statusForm.cost}
                onChange={(e) => setStatusForm({ ...statusForm, cost: e.target.value })}
              />
            </div>

            {statusForm.status === 'RESOLVED' && Number(statusForm.cost) > 0 && (
              <div className="flex items-center justify-between p-2.5 border rounded-lg text-xs">
                <div>
                  <p className="font-semibold">Auto-Record Expense</p>
                  <p className="text-[11px] text-muted-foreground">Bridge cost to expenses ledger</p>
                </div>
                <Switch
                  checked={statusForm.create_expense}
                  onCheckedChange={(checked) => setStatusForm({ ...statusForm, create_expense: checked })}
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStatusModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Confirm Update</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE COMPLAINT MODAL */}
      <Dialog open={complaintModalOpen} onOpenChange={setComplaintModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquareWarning className="h-5 w-5 text-amber-600" /> Log Tenant Complaint
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateComplaint} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Tenant</Label>
              <Select
                value={complaintForm.tenant_id}
                onValueChange={(val) => setComplaintForm({ ...complaintForm, tenant_id: val })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select tenant" />
                </SelectTrigger>
                <SelectContent>
                  {tenants.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.full_name} ({t.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Subject</Label>
              <Input
                required
                placeholder="Brief summary of grievance"
                value={complaintForm.subject}
                onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Description</Label>
              <Input
                required
                placeholder="Full details of complaint"
                value={complaintForm.description}
                onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setComplaintModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={complaintSubmitting}>
                Log Complaint
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* RESPOND COMPLAINT MODAL */}
      <Dialog open={respondModalOpen} onOpenChange={setRespondModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Respond to Complaint</DialogTitle>
            <DialogDescription>{selectedComplaint?.subject}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRespondComplaint} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={responseForm.status}
                onValueChange={(val) => setResponseForm({ ...responseForm, status: val })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_REVIEW">In Review</SelectItem>
                  <SelectItem value="RESOLVED">Resolved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Official Response</Label>
              <Input
                required
                placeholder="Enter resolution notes or explanation"
                value={responseForm.response}
                onChange={(e) => setResponseForm({ ...responseForm, response: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRespondModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Submit Response</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* POST NOTICE MODAL */}
      <Dialog open={noticeModalOpen} onOpenChange={setNoticeModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" /> Broadcast Notice
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Target Building</Label>
              <Select
                value={noticeForm.building_id}
                onValueChange={(val) => setNoticeForm({ ...noticeForm, building_id: val })}
              >
                <SelectTrigger>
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

            <div className="space-y-1">
              <Label>Notice Title</Label>
              <Input
                required
                placeholder="e.g. Water Tank Maintenance, Rent Reminder"
                value={noticeForm.title}
                onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Notice Message</Label>
              <Input
                required
                placeholder="Full announcement body"
                value={noticeForm.body}
                onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Publish Date</Label>
                <Input
                  type="date"
                  value={noticeForm.publish_on}
                  onChange={(e) => setNoticeForm({ ...noticeForm, publish_on: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Expiration Date</Label>
                <Input
                  type="date"
                  value={noticeForm.expires_on}
                  onChange={(e) => setNoticeForm({ ...noticeForm, expires_on: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 border rounded-lg">
              <div>
                <p className="font-semibold">Pin Notice</p>
                <p className="text-[11px] text-muted-foreground">Keep at the top of notice boards</p>
              </div>
              <Switch
                checked={noticeForm.is_pinned}
                onCheckedChange={(checked) => setNoticeForm({ ...noticeForm, is_pinned: checked })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNoticeModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={noticeSubmitting}>
                Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADD MECHANIC MODAL */}
      <Dialog open={mechModalOpen} onOpenChange={setMechModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Register Technician
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateMechanic} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                required
                placeholder="e.g. Md. Sumon"
                value={mechForm.name}
                onChange={(e) => setMechForm({ ...mechForm, name: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Skill / Trade</Label>
              <Input
                required
                placeholder="e.g. Electrician, Lift Technician, Painter"
                value={mechForm.skill}
                onChange={(e) => setMechForm({ ...mechForm, skill: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Phone Number</Label>
              <Input
                required
                placeholder="01XXXXXXXXX"
                value={mechForm.phone}
                onChange={(e) => setMechForm({ ...mechForm, phone: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Workshop Address / Notes</Label>
              <Input
                placeholder="Address or workshop location"
                value={mechForm.address}
                onChange={(e) => setMechForm({ ...mechForm, address: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMechModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={mechSubmitting}>
                Save Mechanic
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
