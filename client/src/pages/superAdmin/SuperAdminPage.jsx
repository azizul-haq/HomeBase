import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  Plus,
  Search,
  LogOut,
  ShieldCheck,
  CalendarPlus,
  Ban,
  Play,
  Settings2,
  RefreshCw,
  Check,
  X,
  Building2,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { HomeBaseLogo } from '@/components/common/HomeBaseLogo';

const formatBDT = (amount) =>
  `৳${Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;

const statusBadgeClass = (status) => {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'GRACE':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30';
    case 'READ_ONLY':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30';
    case 'SUSPENDED':
      return 'bg-destructive/15 text-destructive border-destructive/30';
    case 'APPROVED':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'PENDING':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30';
    case 'REJECTED':
      return 'bg-destructive/15 text-destructive border-destructive/30';
    default:
      return '';
  }
};

export default function SuperAdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState(null);
  const [owners, setOwners] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Onboard New Client modal
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [onboardSubmitting, setOnboardSubmitting] = useState(false);
  const [onboardForm, setOnboardForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    workspace_name: '',
    billing_cycle: 'YEARLY',
    setup_fee_paid: '15000',
    maintenance_fee: '10000',
    max_units: '',
    expires_at: '',
    grace_days: '7',
    notes: '',
  });

  // Edit License modal
  const [editOwner, setEditOwner] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editForm, setEditForm] = useState({
    status: 'ACTIVE',
    billing_cycle: 'YEARLY',
    maintenance_fee: '',
    max_units: '',
    expires_at: '',
    grace_days: '7',
    notes: '',
  });

  // Review Payment modal
  const [reviewPayment, setReviewPayment] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVE');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, ownRes, payRes] = await Promise.all([
        api.get('/super-admin/overview'),
        api.get('/super-admin/owners'),
        api.get('/super-admin/payments'),
      ]);
      setOverview(ovRes.data);
      setOwners(ownRes.data || []);
      setPayments(payRes.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load Super Admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    setOnboardSubmitting(true);
    try {
      await api.post('/super-admin/owners', {
        ...onboardForm,
        setup_fee_paid: Number(onboardForm.setup_fee_paid || 0),
        maintenance_fee: Number(onboardForm.maintenance_fee || 0),
        max_units: onboardForm.max_units === '' ? null : Number(onboardForm.max_units),
        grace_days: Number(onboardForm.grace_days || 7),
        expires_at: onboardForm.expires_at || undefined,
      });
      toast.success('New client workspace provisioned successfully');
      setOnboardOpen(false);
      setOnboardForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        workspace_name: '',
        billing_cycle: 'YEARLY',
        setup_fee_paid: '15000',
        maintenance_fee: '10000',
        max_units: '',
        expires_at: '',
        grace_days: '7',
        notes: '',
      });
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to onboard client');
    } finally {
      setOnboardSubmitting(false);
    }
  };

  const openEditModal = (owner) => {
    setEditOwner(owner);
    setEditForm({
      status: owner.license_status || 'ACTIVE',
      billing_cycle: owner.billing_cycle || 'YEARLY',
      maintenance_fee: String(owner.maintenance_fee ?? 10000),
      max_units: owner.max_units === null || owner.max_units === undefined ? '' : String(owner.max_units),
      expires_at: owner.expires_at ? String(owner.expires_at).slice(0, 10) : '',
      grace_days: String(owner.grace_days ?? 7),
      notes: owner.notes || '',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editOwner) return;
    setEditSubmitting(true);
    try {
      await api.patch(`/super-admin/owners/${editOwner.id}/license`, {
        status: editForm.status,
        billing_cycle: editForm.billing_cycle,
        maintenance_fee: Number(editForm.maintenance_fee || 0),
        max_units: editForm.max_units === '' ? null : Number(editForm.max_units),
        expires_at: editForm.expires_at || undefined,
        grace_days: Number(editForm.grace_days || 7),
        notes: editForm.notes,
      });
      toast.success('Client license updated');
      setEditOwner(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update license');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleQuickExtend = async (owner, months) => {
    try {
      const base = owner.expires_at ? new Date(String(owner.expires_at).slice(0, 10)) : new Date();
      const today = new Date();
      const start = base > today ? base : today;
      start.setMonth(start.getMonth() + months);
      const nextDate = start.toISOString().slice(0, 10);

      await api.patch(`/super-admin/owners/${owner.id}/license`, {
        expires_at: nextDate,
        status: 'ACTIVE',
      });
      toast.success(`Extended ${owner.workspace_name || owner.name} to ${nextDate}`);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to extend license');
    }
  };

  const handleToggleSuspend = async (owner) => {
    const isSuspended = owner.effective_status === 'SUSPENDED' || owner.license_status === 'SUSPENDED';
    const nextStatus = isSuspended ? 'ACTIVE' : 'SUSPENDED';
    try {
      await api.patch(`/super-admin/owners/${owner.id}/license`, { status: nextStatus });
      toast.success(
        nextStatus === 'SUSPENDED'
          ? `Suspended ${owner.workspace_name || owner.name}`
          : `Reactivated ${owner.workspace_name || owner.name}`
      );
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const openReviewModal = (payment, action) => {
    setReviewPayment(payment);
    setReviewAction(action);
    setReviewNote('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewPayment) return;
    setReviewSubmitting(true);
    try {
      await api.patch(`/super-admin/payments/${reviewPayment.id}/review`, {
        action: reviewAction,
        admin_note: reviewNote,
      });
      toast.success(
        reviewAction === 'APPROVE'
          ? 'Payment approved & license extended!'
          : 'Payment rejected'
      );
      setReviewPayment(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to review payment');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const filteredOwners = owners.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.name?.toLowerCase().includes(q) ||
      o.email?.toLowerCase().includes(q) ||
      o.workspace_name?.toLowerCase().includes(q) ||
      o.phone?.toLowerCase().includes(q)
    );
  });

  const pendingPaymentsCount = payments.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col">
      {/* Top Navbar */}
      <header className="h-16 border-b bg-card px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <HomeBaseLogo className="h-7" />
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Super Admin
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchAll} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <ThemeToggle />
          <div className="hidden md:flex flex-col text-right text-xs">
            <span className="font-medium">{user?.name || 'Super Admin'}</span>
            <span className="text-muted-foreground">{user?.email}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-destructive gap-1.5">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">SaaS Licensing & Client Workspaces</h1>
            <p className="text-sm text-muted-foreground">
              Onboard property owners, manage maintenance licenses, and verify bKash/Nagad renewals.
            </p>
          </div>
          <Button onClick={() => setOnboardOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Onboard New Client
          </Button>
        </div>

        {/* KPI Cards */}
        {loading && !overview ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total Clients</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview?.total_clients ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {overview?.suspended_clients ?? 0} suspended
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Active Licenses</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {overview?.active_clients ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Healthy workspaces</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Expiring (15d)</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {overview?.expiring_in_15_days ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Due for renewal soon</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Expired (Read-Only)</CardTitle>
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">
                  {overview?.expired_clients ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Past grace period</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total Revenue</CardTitle>
                <Wallet className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatBDT(overview?.total_revenue)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Setup {formatBDT(overview?.total_setup_revenue)} · Maint {formatBDT(overview?.total_maintenance_revenue)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Tabs */}
        <Tabs defaultValue="clients" className="space-y-4">
          <TabsList>
            <TabsTrigger value="clients" className="gap-2">
              <Building2 className="h-4 w-4" />
              Client Owners ({owners.length})
            </TabsTrigger>
            <TabsTrigger value="renewals" className="gap-2">
              <Wallet className="h-4 w-4" />
              Maintenance Renewals
              {pendingPaymentsCount > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-[10px]">
                  {pendingPaymentsCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Client Owners */}
          <TabsContent value="clients">
            <Card>
              <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">Client Owners</CardTitle>
                  <CardDescription>Manage workspace licenses, unit caps, and expiry dates.</CardDescription>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search owner, email, workspace..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Workspace & Owner</TableHead>
                        <TableHead>Units</TableHead>
                        <TableHead>Plan / Fee</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Expires At</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOwners.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                            No client owners found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredOwners.map((owner) => (
                          <TableRow key={owner.id}>
                            <TableCell>
                              <div className="font-medium">{owner.workspace_name || `${owner.name}'s Workspace`}</div>
                              <div className="text-xs text-muted-foreground">
                                {owner.name} · {owner.email}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-mono text-sm">
                                {owner.unit_count} / {owner.max_units ?? '∞'}
                              </span>
                              <div className="text-xs text-muted-foreground">
                                {owner.building_count} building(s)
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm font-medium">
                                {formatBDT(owner.maintenance_fee)} / {owner.billing_cycle === 'MONTHLY' ? 'mo' : 'yr'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Setup: {formatBDT(owner.setup_fee_paid)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={statusBadgeClass(owner.effective_status)}>
                                {owner.effective_status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm font-mono">
                                {owner.expires_at ? String(owner.expires_at).slice(0, 10) : '—'}
                              </div>
                              {owner.days_remaining !== null && (
                                <div className="text-xs text-muted-foreground">
                                  {owner.days_remaining >= 0
                                    ? `${owner.days_remaining}d left`
                                    : `${Math.abs(owner.days_remaining)}d overdue`}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs gap-1"
                                  onClick={() => handleQuickExtend(owner, 12)}
                                  title="Quick extend +1 Year"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  +1Y
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs gap-1"
                                  onClick={() => openEditModal(owner)}
                                >
                                  <Settings2 className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant={owner.effective_status === 'SUSPENDED' ? 'default' : 'destructive'}
                                  className="h-8 text-xs gap-1"
                                  onClick={() => handleToggleSuspend(owner)}
                                >
                                  {owner.effective_status === 'SUSPENDED' ? (
                                    <>
                                      <Play className="h-3.5 w-3.5" /> Activate
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="h-3.5 w-3.5" /> Suspend
                                    </>
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: Maintenance Renewals */}
          <TabsContent value="renewals">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Maintenance Renewal Submissions</CardTitle>
                <CardDescription>
                  Verify manual bKash, Nagad, Bank, or Cash TrxID submissions from property owners.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Owner / Workspace</TableHead>
                        <TableHead>Cycle & Amount</TableHead>
                        <TableHead>Method & TrxID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="text-right">Review</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                            No maintenance renewal payments submitted yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        payments.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell>
                              <div className="font-medium">{p.workspace_name || p.owner_name}</div>
                              <div className="text-xs text-muted-foreground">{p.owner_email}</div>
                            </TableCell>
                            <TableCell>
                              <div className="font-semibold">{formatBDT(p.amount)}</div>
                              <div className="text-xs text-muted-foreground">{p.billing_cycle}</div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Badge variant="secondary" className="text-[10px]">
                                  {p.payment_method}
                                </Badge>
                                <span className="font-mono text-xs font-semibold">{p.trx_id}</span>
                              </div>
                              {p.sender_phone && (
                                <div className="text-xs text-muted-foreground mt-0.5">
                                  From: {p.sender_phone}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={statusBadgeClass(p.status)}>
                                {p.status}
                              </Badge>
                              {p.admin_note && (
                                <div className="text-xs text-muted-foreground mt-1 max-w-[200px] truncate">
                                  {p.admin_note}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {new Date(p.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              {p.status === 'PENDING' ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <Button
                                    size="sm"
                                    className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700"
                                    onClick={() => openReviewModal(p, 'APPROVE')}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="h-8 text-xs gap-1"
                                    onClick={() => openReviewModal(p, 'REJECT')}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  {p.approved_by_name ? `By ${p.approved_by_name}` : 'Reviewed'}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Onboard New Client Modal */}
      <Dialog open={onboardOpen} onOpenChange={setOnboardOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Onboard New Client Owner</DialogTitle>
            <DialogDescription>
              Provision a new property owner account in Supabase Auth and initialize their workspace license.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleOnboardSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Owner Full Name *</Label>
                <Input
                  required
                  value={onboardForm.name}
                  onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                  placeholder="e.g. Azizul Haque"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Workspace Name</Label>
                <Input
                  value={onboardForm.workspace_name}
                  onChange={(e) => setOnboardForm({ ...onboardForm, workspace_name: e.target.value })}
                  placeholder="e.g. GreenView Properties"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Email Address *</Label>
                <Input
                  type="email"
                  required
                  value={onboardForm.email}
                  onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                  placeholder="owner@company.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  value={onboardForm.phone}
                  onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Temporary Password *</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={onboardForm.password}
                  onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                  placeholder="Min 8 characters"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Billing Cycle</Label>
                <Select
                  value={onboardForm.billing_cycle}
                  onValueChange={(val) =>
                    setOnboardForm({
                      ...onboardForm,
                      billing_cycle: val,
                      maintenance_fee: val === 'MONTHLY' ? '1000' : '10000',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YEARLY">YEARLY</SelectItem>
                    <SelectItem value="MONTHLY">MONTHLY</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Setup Fee Paid (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  value={onboardForm.setup_fee_paid}
                  onChange={(e) => setOnboardForm({ ...onboardForm, setup_fee_paid: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Maintenance Fee (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  value={onboardForm.maintenance_fee}
                  onChange={(e) => setOnboardForm({ ...onboardForm, maintenance_fee: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Units (Blank = ∞)</Label>
                <Input
                  type="number"
                  min="1"
                  value={onboardForm.max_units}
                  onChange={(e) => setOnboardForm({ ...onboardForm, max_units: e.target.value })}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Expires At (Optional)</Label>
                <Input
                  type="date"
                  value={onboardForm.expires_at}
                  onChange={(e) => setOnboardForm({ ...onboardForm, expires_at: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Grace Days</Label>
                <Input
                  type="number"
                  min="0"
                  value={onboardForm.grace_days}
                  onChange={(e) => setOnboardForm({ ...onboardForm, grace_days: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Admin Notes</Label>
              <Textarea
                rows={2}
                value={onboardForm.notes}
                onChange={(e) => setOnboardForm({ ...onboardForm, notes: e.target.value })}
                placeholder="Optional setup agreement notes..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOnboardOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={onboardSubmitting}>
                {onboardSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Provision Client
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit License Modal */}
      <Dialog open={!!editOwner} onOpenChange={(open) => !open && setEditOwner(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Client License</DialogTitle>
            <DialogDescription>
              {editOwner?.workspace_name || editOwner?.name} ({editOwner?.email})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(val) => setEditForm({ ...editForm, status: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="GRACE">GRACE</SelectItem>
                    <SelectItem value="READ_ONLY">READ_ONLY</SelectItem>
                    <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Billing Cycle</Label>
                <Select
                  value={editForm.billing_cycle}
                  onValueChange={(val) => setEditForm({ ...editForm, billing_cycle: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YEARLY">YEARLY</SelectItem>
                    <SelectItem value="MONTHLY">MONTHLY</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Maintenance Fee (৳)</Label>
                <Input
                  type="number"
                  min="0"
                  value={editForm.maintenance_fee}
                  onChange={(e) => setEditForm({ ...editForm, maintenance_fee: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Units (Blank = ∞)</Label>
                <Input
                  type="number"
                  min="1"
                  value={editForm.max_units}
                  onChange={(e) => setEditForm({ ...editForm, max_units: e.target.value })}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Expires At</Label>
                <Input
                  type="date"
                  value={editForm.expires_at}
                  onChange={(e) => setEditForm({ ...editForm, expires_at: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Grace Days</Label>
                <Input
                  type="number"
                  min="0"
                  value={editForm.grace_days}
                  onChange={(e) => setEditForm({ ...editForm, grace_days: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOwner(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={editSubmitting}>
                {editSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Payment Modal */}
      <Dialog open={!!reviewPayment} onOpenChange={(open) => !open && setReviewPayment(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'APPROVE' ? 'Approve Renewal Payment' : 'Reject Renewal Payment'}
            </DialogTitle>
            <DialogDescription>
              {reviewPayment?.workspace_name || reviewPayment?.owner_name} · {formatBDT(reviewPayment?.amount)} ({reviewPayment?.billing_cycle}) · TrxID: <span className="font-mono font-semibold">{reviewPayment?.trx_id}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            {reviewAction === 'APPROVE' && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
                Approving will extend the owner&apos;s license by{' '}
                <strong>{reviewPayment?.billing_cycle === 'MONTHLY' ? '1 month' : '1 year'}</strong>{' '}
                and set status to <strong>ACTIVE</strong>.
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Admin Note (Optional)</Label>
              <Textarea
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewAction === 'APPROVE'
                    ? 'Verified in bKash merchant app...'
                    : 'Reason for rejection (e.g. TrxID not found)...'
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewPayment(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={reviewAction === 'APPROVE' ? 'default' : 'destructive'}
                disabled={reviewSubmitting}
              >
                {reviewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {reviewAction === 'APPROVE' ? 'Confirm Approval' : 'Confirm Rejection'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
