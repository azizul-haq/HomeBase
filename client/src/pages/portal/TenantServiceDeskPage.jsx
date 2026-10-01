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
import { formatDate } from '@/lib/utils';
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
        return <Badge variant="destructive" className="text-[10px]">URGENT</Badge>;
      case 'HIGH':
        return <Badge className="text-[10px] bg-amber-500 hover:bg-amber-600 text-white">HIGH</Badge>;
      case 'LOW':
        return <Badge variant="outline" className="text-[10px]">LOW</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px]">MEDIUM</Badge>;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OPEN':
        return <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-600">OPEN</Badge>;
      case 'ASSIGNED':
        return <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600 border border-blue-500/20">ASSIGNED</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="secondary" className="text-[10px] bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">IN PROGRESS</Badge>;
      case 'RESOLVED':
        return <Badge className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white">RESOLVED</Badge>;
      case 'CLOSED':
        return <Badge variant="outline" className="text-[10px]">CLOSED</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px]">{status}</Badge>;
    }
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
                          REQ-{String(m.id).padStart(4, '0')}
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
                                <span className="text-[11px] text-muted-foreground font-mono">({m.mechanic_phone})</span>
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
        </TabsContent>

        {/* TAB 2: COMPLAINTS */}
        <TabsContent value="complaints">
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
                          CMP-{String(c.id).padStart(4, '0')}
                        </TableCell>
                        <TableCell className="font-semibold text-xs text-foreground">
                          {c.subject}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-sm truncate">
                          {c.description}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              c.status === 'RESOLVED'
                                ? 'success'
                                : c.status === 'INVESTIGATING'
                                ? 'secondary'
                                : 'outline'
                            }
                            className="text-[10px]"
                          >
                            {c.status}
                          </Badge>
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
                      <SelectItem value="MEDIUM">Medium (Normal)</SelectItem>
                      <SelectItem value="HIGH">High (Urgent Attention)</SelectItem>
                      <SelectItem value="URGENT">Urgent (Emergency/Leak)</SelectItem>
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
