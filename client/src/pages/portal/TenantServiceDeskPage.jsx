import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatHumanLabel, formatEntityId } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { toast } from 'sonner';
import {
  Wrench,
  AlertCircle,
  PlusCircle,
  Clock,
  CheckCircle2,
  UserCheck,
  Phone,
  HelpCircle,
  MessageSquareWarning,
} from 'lucide-react';

export default function TenantServiceDeskPage() {
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Maintenance dialog state
  const [maintDialogOpen, setMaintDialogOpen] = useState(false);
  const [maintTitle, setMaintTitle] = useState('');
  const [maintCategory, setMaintCategory] = useState('Plumbing');
  const [maintPriority, setMaintPriority] = useState('MEDIUM');
  const [maintDesc, setMaintDesc] = useState('');
  const [submittingMaint, setSubmittingMaint] = useState(false);

  // Complaint dialog state
  const [complaintDialogOpen, setComplaintDialogOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const fetchServiceData = async () => {
    try {
      setLoading(true);
      const [mRes, cRes] = await Promise.all([
        api.get('/portal/maintenance'),
        api.get('/portal/complaints'),
      ]);
      setMaintenanceTickets(mRes.data?.data || mRes.data || []);
      setComplaints(cRes.data?.data || cRes.data || []);
    } catch (err) {
      console.error('Failed to load service desk data:', err);
      toast.error('Could not load service requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceData();
  }, []);

  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    if (!maintTitle.trim()) {
      toast.error('Please enter a request title');
      return;
    }

    try {
      setSubmittingMaint(true);
      await api.post('/portal/maintenance', {
        title: maintTitle,
        category: maintCategory,
        priority: maintPriority,
        description: maintDesc,
      });

      toast.success('Maintenance ticket submitted to management');
      setMaintDialogOpen(false);
      setMaintTitle('');
      setMaintDesc('');
      setMaintCategory('Plumbing');
      setMaintPriority('MEDIUM');
      fetchServiceData();
    } catch (err) {
      console.error('Failed to submit maintenance request:', err);
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmittingMaint(false);
    }
  };

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    if (!complaintSubject.trim() || !complaintDesc.trim()) {
      toast.error('Please provide both subject and description');
      return;
    }

    try {
      setSubmittingComplaint(true);
      await api.post('/portal/complaints', {
        subject: complaintSubject,
        description: complaintDesc,
      });

      toast.success('Complaint submitted for property review');
      setComplaintDialogOpen(false);
      setComplaintSubject('');
      setComplaintDesc('');
      fetchServiceData();
    } catch (err) {
      console.error('Failed to submit complaint:', err);
      toast.error(err.response?.data?.message || 'Failed to submit complaint');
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

  const getStatusBadge = (status) => {
    return <StatusBadge status={status} label={formatHumanLabel(status)} />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Resident Service Desk</h2>
          <p className="text-muted-foreground text-sm">
            Report maintenance issues, track repairs, or submit feedback to property management.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" className="gap-1.5" onClick={() => setMaintDialogOpen(true)}>
            <PlusCircle className="h-4 w-4" /> Request Repair
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setComplaintDialogOpen(true)}>
            <MessageSquareWarning className="h-4 w-4" /> Lodge Complaint
          </Button>
        </div>
      </div>

      <Tabs defaultValue="maintenance" className="space-y-4">
        <TabsList>
          <TabsTrigger value="maintenance" className="gap-1.5 text-xs">
            <Wrench className="h-3.5 w-3.5" /> Maintenance Tickets ({maintenanceTickets.length})
          </TabsTrigger>
          <TabsTrigger value="complaints" className="gap-1.5 text-xs">
            <MessageSquareWarning className="h-3.5 w-3.5" /> Complaints & Feedback ({complaints.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MAINTENANCE */}
        <TabsContent value="maintenance">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket #</TableHead>
                      <TableHead>Issue / Subject</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Date Filed</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned Technician</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                          Loading maintenance history...
                        </TableCell>
                      </TableRow>
                    ) : maintenanceTickets.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          No maintenance requests filed. Everything looks good in your home!
                        </TableCell>
                      </TableRow>
                    ) : (
                      maintenanceTickets.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell className="font-mono text-xs font-semibold text-primary">
                            {formatEntityId('maintenance', m.id)}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5">
                              <p className="font-semibold text-xs text-foreground">{m.title}</p>
                              {m.description && (
                                <p className="text-[11px] text-muted-foreground line-clamp-1">{m.description}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{m.category}</TableCell>
                          <TableCell>{getPriorityBadge(m.priority)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{formatDate(m.created_at)}</TableCell>
                          <TableCell>{getStatusBadge(m.status)}</TableCell>
                          <TableCell className="text-xs">
                            {m.mechanic_name ? (
                              <div className="flex items-center gap-1.5 text-foreground">
                                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="font-medium">{m.mechanic_name}</span>
                                {m.mechanic_phone && (
                                  <a
                                    href={`tel:${m.mechanic_phone}`}
                                    className="text-[11px] text-[#0F766E] font-mono hover:underline"
                                  >
                                    ({m.mechanic_phone})
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground italic text-[11px]">Unassigned</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Maintenance Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-6 text-center text-xs text-[#64748B]">
                Loading maintenance history...
              </div>
            ) : maintenanceTickets.length === 0 ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-8 text-center text-xs text-[#64748B]">
                No maintenance requests filed. Everything looks good in your home!
              </div>
            ) : (
              maintenanceTickets.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10.5px] font-semibold text-[#64748B]">
                        {formatEntityId('maintenance', m.id)} · {m.category}
                      </div>
                      <h4 className="text-[13.5px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                        {m.title}
                      </h4>
                    </div>
                    {getStatusBadge(m.status)}
                  </div>
                  {m.description && (
                    <p className="text-[11.5px] text-[#475569]">{m.description}</p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-[#E5EAEB] text-[11px]">
                    {getPriorityBadge(m.priority)}
                    <span className="text-[#64748B]">{formatDate(m.created_at)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#475569]">
                      Tech: <strong className="text-[#0F172A]">{m.mechanic_name || 'Unassigned'}</strong>
                    </span>
                    {m.mechanic_phone && (
                      <a
                        href={`tel:${m.mechanic_phone}`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#E6F4F2] text-[#0F766E] px-2.5 py-1 font-semibold text-[11px]"
                      >
                        <Phone className="h-3 w-3" /> Call
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 2: COMPLAINTS */}
        <TabsContent value="complaints">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case #</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Date Logged</TableHead>
                      <TableHead>Resolution Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                          Loading complaints history...
                        </TableCell>
                      </TableRow>
                    ) : complaints.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12 text-xs text-muted-foreground">
                          No complaints logged on your resident account.
                        </TableCell>
                      </TableRow>
                    ) : (
                      complaints.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-mono text-xs font-semibold text-primary">
                            {formatEntityId('complaint', c.id)}
                          </TableCell>
                          <TableCell className="font-semibold text-xs text-foreground">
                            {c.subject}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-sm">
                            <p className="line-clamp-2">{c.description}</p>
                            {c.response && (
                              <div className="mt-2 rounded-md border border-[#147A6E]/20 bg-[#E6F4F2]/60 px-2.5 py-1.5 text-[11px] text-[#0F172A]">
                                <span className="font-semibold text-[#0F766E]">Management Reply: </span>
                                <span>{c.response}</span>
                                {c.responded_at && (
                                  <span className="block text-[10px] text-[#64748B] mt-0.5">
                                    {formatDate(c.responded_at)}
                                  </span>
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                c.status === 'RESOLVED'
                                  ? 'success'
                                  : c.status === 'INVESTIGATING' || c.status === 'IN_REVIEW'
                                  ? 'secondary'
                                  : 'outline'
                              }
                              className="text-[10px]"
                            >
                              {formatHumanLabel(c.status)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Complaint Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-6 text-center text-xs text-[#64748B]">
                Loading complaints history...
              </div>
            ) : complaints.length === 0 ? (
              <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-8 text-center text-xs text-[#64748B]">
                No complaints logged on your resident account.
              </div>
            ) : (
              complaints.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-[10px] border border-[#E5EAEB] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10.5px] font-semibold text-[#64748B]">
                        {formatEntityId('complaint', c.id)} · {formatDate(c.created_at)}
                      </div>
                      <h4 className="text-[13.5px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                        {c.subject}
                      </h4>
                    </div>
                    <Badge
                      variant={
                        c.status === 'RESOLVED'
                          ? 'success'
                          : c.status === 'INVESTIGATING' || c.status === 'IN_REVIEW'
                          ? 'secondary'
                          : 'outline'
                      }
                      className="text-[10px]"
                    >
                      {formatHumanLabel(c.status)}
                    </Badge>
                  </div>
                  <p className="text-[11.5px] text-[#475569]">{c.description}</p>
                  {c.response && (
                    <div className="rounded-lg border border-[#147A6E]/20 bg-[#E6F4F2]/60 px-3 py-2 text-[11.5px] text-[#0F172A]">
                      <span className="font-semibold text-[#0F766E] block text-[10.5px] uppercase tracking-[0.4px] mb-0.5">
                        Management Reply{c.responded_at ? ` · ${formatDate(c.responded_at)}` : ''}
                      </span>
                      <p>{c.response}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* NEW MAINTENANCE REQUEST DIALOG */}
      <Dialog open={maintDialogOpen} onOpenChange={setMaintDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateMaintenance}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-primary" /> New Maintenance Request
              </DialogTitle>
              <DialogDescription>
                Describe the repair or maintenance required in your apartment unit.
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
                  rows={4}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="Provide any details that will help our technician diagnose and fix the issue..."
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingMaint} className="gap-1.5">
                {submittingMaint ? 'Submitting...' : 'Submit Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* NEW COMPLAINT DIALOG */}
      <Dialog open={complaintDialogOpen} onOpenChange={setComplaintDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateComplaint}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquareWarning className="h-5 w-5 text-destructive" /> Lodge Resident Complaint
              </DialogTitle>
              <DialogDescription>
                Submit an issue or feedback directly to property management for private resolution.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="complaint_subject">Subject *</Label>
                <Input
                  id="complaint_subject"
                  placeholder="e.g. Unreasonable noise during late night hours"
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
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
              <Button type="submit" disabled={submittingComplaint} variant="destructive" className="gap-1.5">
                {submittingComplaint ? 'Submitting...' : 'Lodge Complaint'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
