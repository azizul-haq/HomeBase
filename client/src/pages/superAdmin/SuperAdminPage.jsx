import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { formatMoney, formatDate, formatEntityId } from '@/lib/utils';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { WorkspaceSearchModal } from '@/components/common/WorkspaceSearchModal';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  Plus,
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
  Search,
} from 'lucide-react';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

const PAGE_SIZE = 10;

export default function SuperAdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState(null);
  const [owners, setOwners] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('clients');
  const [searchOpen, setSearchOpen] = useState(false);
  const [ownerPage, setOwnerPage] = useState(1);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [paymentPage, setPaymentPage] = useState(1);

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

  // Suspend Confirmation AlertDialog
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspending, setSuspending] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/super-admin/login');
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
      toast.success('New client workspace provisioned with default bill & expense categories');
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

  const handleSuspendOrActivateClick = (owner) => {
    const isSuspended = owner.effective_status === 'SUSPENDED' || owner.license_status === 'SUSPENDED';
    if (!isSuspended) {
      setSuspendTarget(owner);
      return;
    }
    executeStatusChange(owner, 'ACTIVE');
  };

  const executeStatusChange = async (owner, nextStatus) => {
    setSuspending(true);
    try {
      await api.patch(`/super-admin/owners/${owner.id}/license`, { status: nextStatus });
      toast.success(
        nextStatus === 'SUSPENDED'
          ? `Suspended ${owner.workspace_name || owner.name}`
          : `Reactivated ${owner.workspace_name || owner.name}`
      );
      setSuspendTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    } finally {
      setSuspending(false);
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

  const filteredOwners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return owners;
    return owners.filter(
      (o) =>
        formatEntityId('license', o.license_id || o.id).toLowerCase().includes(q) ||
        o.name?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.workspace_name?.toLowerCase().includes(q) ||
        o.phone?.toLowerCase().includes(q)
    );
  }, [owners, search]);

  const ownerTotalPages = Math.max(1, Math.ceil(filteredOwners.length / PAGE_SIZE));
  const pagedOwners = filteredOwners.slice((ownerPage - 1) * PAGE_SIZE, ownerPage * PAGE_SIZE);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus =
        paymentStatusFilter === 'ALL' ||
        String(p.status || '').toUpperCase() === paymentStatusFilter;
      const matchesSearch =
        !q ||
        formatEntityId('renewal', p.id).toLowerCase().includes(q) ||
        p.workspace_name?.toLowerCase().includes(q) ||
        p.owner_name?.toLowerCase().includes(q) ||
        p.owner_email?.toLowerCase().includes(q) ||
        p.trx_id?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [payments, paymentSearch, paymentStatusFilter]);

  const paymentTotalPages = Math.max(1, Math.ceil(filteredPayments.length / PAGE_SIZE));
  const pagedPayments = filteredPayments.slice(
    (paymentPage - 1) * PAGE_SIZE,
    paymentPage * PAGE_SIZE
  );

  const pendingPaymentsCount = payments.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col">
      {/* Top Navbar */}
      <header className="h-[58px] border-b border-[#234949] bg-[#122D2D] text-white px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 shrink-0">
          <HomeBaseIcon className="h-8 w-8 shrink-0" />
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-bold text-white">HomeBase</span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#147A6E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
              <ShieldCheck className="h-3 w-3" />
              Platform Admin
            </span>
          </div>
        </div>

        {/* Global Quick Search Trigger (Super Admin Ctrl+K) */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden md:flex items-center justify-between gap-3 h-9 px-3 w-[260px] lg:w-[340px] rounded-xl border border-[#2A5353] bg-[#183939] hover:border-[#17CF97]/60 text-[12.5px] text-[#E2F1F0] transition-colors shrink-0"
          aria-label="Open platform quick search"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
            <span className="truncate">Search workspaces, owners, join codes…</span>
          </span>
          <kbd className="inline-flex items-center rounded border border-[#2A5353] bg-[#0E2424] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#D1E5E4] shrink-0">
            Ctrl K
          </kbd>
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            title="Search (Ctrl+K)"
            aria-label="Search"
            className="md:hidden h-8 w-8 rounded-lg bg-[#183939] border border-[#2A5353] flex items-center justify-center text-[#17CF97]"
          >
            <Search className="h-4 w-4" />
          </button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAll}
            className="gap-1.5 bg-[#183939] border-[#244D4D] text-[#D1E5E4] hover:bg-[#1A3E3E] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <div className="hidden md:flex flex-col text-right text-xs">
            <span className="font-medium text-white">{user?.name || 'Super Admin'}</span>
            <span className="text-[#C4DFDE]">{user?.email}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-[#D1E5E4] hover:text-white hover:bg-[#1A3E3E] gap-1.5"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[18px] font-bold text-[#0F172A]">SaaS Licensing &amp; Client Workspaces</h1>
            <p className="text-[12px] text-[#475569]">
              Onboard property owners, manage maintenance licenses, and verify bKash/Nagad renewals.
            </p>
          </div>
          <Button
            onClick={() => setOnboardOpen(true)}
            className="gap-2 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
          >
            <Plus className="h-4 w-4" />
            Onboard New Client
          </Button>
        </div>

        {/* KPI Cards */}
        {loading && !overview ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-[10px]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <KpiCard
              label="TOTAL CLIENTS"
              value={overview?.total_clients ?? 0}
              subtitle={`${overview?.suspended_clients ?? 0} suspended`}
              icon={Users}
              accent="blue"
            />
            <KpiCard
              label="ACTIVE LICENSES"
              value={overview?.active_clients ?? 0}
              subtitle="Healthy workspaces"
              icon={CheckCircle2}
              accent="emerald"
            />
            <KpiCard
              label="EXPIRING (15D)"
              value={overview?.expiring_in_15_days ?? 0}
              subtitle="Due for renewal soon"
              icon={Clock}
              accent="amber"
            />
            <KpiCard
              label="EXPIRED (READ-ONLY)"
              value={overview?.expired_clients ?? 0}
              subtitle="Past grace period"
              icon={AlertTriangle}
              accent="red"
            />
            <KpiCard
              label="TOTAL REVENUE"
              value={formatMoney(overview?.total_revenue ?? 0)}
              subtitle={`Setup ${formatMoney(overview?.total_setup_revenue ?? 0)} · Maint ${formatMoney(overview?.total_maintenance_revenue ?? 0)}`}
              icon={Wallet}
              accent="teal"
            />
          </div>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white border border-[#E5EAEB] p-1 rounded-[10px]">
            <TabsTrigger
              value="clients"
              className="gap-2 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
            >
              <Building2 className="h-4 w-4" />
              Client Owners ({owners.length})
            </TabsTrigger>
            <TabsTrigger
              value="renewals"
              className="gap-2 text-xs data-[state=active]:bg-[#147A6E] data-[state=active]:text-white rounded-lg"
            >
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
            <DataTableShell
              title="Client Owners"
              subtitle="Manage workspace licenses, unit caps, and expiry dates"
              primaryAction={{
                label: 'Onboard client',
                icon: Plus,
                onClick: () => setOnboardOpen(true),
              }}
              secondaryActions={[
                {
                  label: 'Refresh',
                  icon: RefreshCw,
                  onClick: fetchAll,
                },
              ]}
              searchValue={search}
              onSearchChange={(val) => {
                setSearch(val);
                setOwnerPage(1);
              }}
              searchPlaceholder="Search LIC-ID, owner, email, workspace..."
              columns={[
                { key: 'id', label: 'LICENSE ID' },
                { key: 'workspace', label: 'WORKSPACE & OWNER' },
                { key: 'units', label: 'UNITS' },
                { key: 'plan', label: 'PLAN / FEE' },
                { key: 'status', label: 'STATUS' },
                { key: 'expires', label: 'EXPIRES AT' },
                { key: 'actions', label: 'ACTIONS', align: 'right' },
              ]}
              isEmpty={!loading && pagedOwners.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No client owners found</p>
                  <p className="text-[11px] text-[#475569] mt-1">
                    Click &quot;Onboard client&quot; to provision a new property owner workspace.
                  </p>
                </div>
              }
              pagination={{
                from: filteredOwners.length === 0 ? 0 : (ownerPage - 1) * PAGE_SIZE + 1,
                to: Math.min(ownerPage * PAGE_SIZE, filteredOwners.length),
                total: filteredOwners.length,
                page: ownerPage,
                totalPages: ownerTotalPages,
                onPageChange: setOwnerPage,
              }}
            >
              {pagedOwners.map((owner) => {
                const isSuspended = owner.effective_status === 'SUSPENDED';
                return (
                  <tr key={owner.id} className="hover:bg-[#F8FAFB] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {formatEntityId('license', owner.license_id || owner.id)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F172A]">
                        {owner.workspace_name || `${owner.name}'s Workspace`}
                      </div>
                      <div className="text-[11px] text-[#475569] mt-0.5">
                        {owner.name} · {owner.email}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {owner.unit_count} / {owner.max_units ?? '∞'}
                      </span>
                      <div className="text-[11px] text-[#475569]">
                        {owner.building_count} building(s)
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(owner.maintenance_fee)} / {owner.billing_cycle === 'MONTHLY' ? 'mo' : 'yr'}
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        Setup: {formatMoney(owner.setup_fee_paid)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={owner.effective_status} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-medium text-[#0F172A] tabular-nums">
                        {owner.expires_at ? String(owner.expires_at).slice(0, 10) : '—'}
                      </div>
                      {owner.days_remaining !== null && (
                        <div className="text-[11px] text-[#475569]">
                          {owner.days_remaining >= 0
                            ? `${owner.days_remaining}d left`
                            : `${Math.abs(owner.days_remaining)}d overdue`}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-[11px] gap-1 border-[#E5EAEB] text-[#334155]"
                          onClick={() => handleQuickExtend(owner, 12)}
                          title="Quick extend +1 Year"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-[#0F766E]" />
                          +1Y
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-[11px] gap-1 border-[#E5EAEB] text-[#334155]"
                          onClick={() => openEditModal(owner)}
                        >
                          <Settings2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={isSuspended ? 'default' : 'outline'}
                          className={
                            isSuspended
                              ? 'h-7 px-2 text-[11px] gap-1 bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                              : 'h-7 px-2 text-[11px] gap-1 border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]'
                          }
                          onClick={() => handleSuspendOrActivateClick(owner)}
                        >
                          {isSuspended ? (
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
                    </td>
                  </tr>
                );
              })}
            </DataTableShell>
          </TabsContent>

          {/* Tab 2: Maintenance Renewals */}
          <TabsContent value="renewals">
            <DataTableShell
              title="Maintenance Renewal Submissions"
              subtitle="Verify manual bKash, Nagad, Bank, or Cash TrxID submissions from property owners"
              secondaryActions={[
                {
                  label: 'Refresh',
                  icon: RefreshCw,
                  onClick: fetchAll,
                },
              ]}
              searchValue={paymentSearch}
              onSearchChange={(val) => {
                setPaymentSearch(val);
                setPaymentPage(1);
              }}
              searchPlaceholder="Search workspace, owner, TrxID..."
              filters={
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPaymentPage(1);
                  }}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              }
              columns={[
                { key: 'id', label: 'RENEWAL ID' },
                { key: 'owner', label: 'OWNER / WORKSPACE' },
                { key: 'amount', label: 'CYCLE & AMOUNT' },
                { key: 'method', label: 'METHOD & TRXID' },
                { key: 'status', label: 'STATUS' },
                { key: 'submitted', label: 'SUBMITTED' },
                { key: 'review', label: 'REVIEW', align: 'right' },
              ]}
              isEmpty={!loading && pagedPayments.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No renewal submissions found</p>
                  <p className="text-[11px] text-[#475569] mt-1">
                    Owner maintenance renewal payments will appear here for verification.
                  </p>
                </div>
              }
              pagination={{
                from: filteredPayments.length === 0 ? 0 : (paymentPage - 1) * PAGE_SIZE + 1,
                to: Math.min(paymentPage * PAGE_SIZE, filteredPayments.length),
                total: filteredPayments.length,
                page: paymentPage,
                totalPages: paymentTotalPages,
                onPageChange: setPaymentPage,
              }}
            >
              {pagedPayments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8FAFB] transition-colors">
                  <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                    {formatEntityId('renewal', p.id)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#0F172A]">
                      {p.workspace_name || p.owner_name}
                    </div>
                    <div className="text-[11px] text-[#475569]">{p.owner_email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-[#0F172A] tabular-nums">
                      {formatMoney(p.amount)}
                    </div>
                    <div className="text-[11px] text-[#475569]">{p.billing_cycle}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#E5EAEB] bg-[#F8FAFB] text-[10.5px] font-medium text-[#334155]">
                        {p.payment_method}
                      </span>
                      <span className="font-mono text-[11.5px] font-semibold text-[#0F172A]">
                        {p.trx_id}
                      </span>
                    </div>
                    {p.sender_phone && (
                      <div className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                        From: {p.sender_phone}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={p.status} />
                    {p.admin_note && (
                      <div className="text-[11px] text-[#475569] mt-1 max-w-[200px] truncate">
                        {p.admin_note}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                    {formatDate(p.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    {p.status === 'PENDING' ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          className="h-7 px-2.5 text-[11px] gap-1 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
                          onClick={() => openReviewModal(p, 'APPROVE')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-[11px] gap-1 border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]"
                          onClick={() => openReviewModal(p, 'REJECT')}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#475569]">
                        {p.approved_by_name ? `By ${p.approved_by_name}` : 'Reviewed'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </DataTableShell>
          </TabsContent>
        </Tabs>
      </main>

      {/* Suspend Confirmation AlertDialog */}
      <AlertDialog
        open={!!suspendTarget}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend Workspace License?</AlertDialogTitle>
            <AlertDialogDescription>
              Suspending{' '}
              <span className="font-semibold text-foreground">
                {suspendTarget?.workspace_name || suspendTarget?.name}
              </span>{' '}
              will immediately block API access for the owner, all managers, and linked residents until reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={suspending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => suspendTarget && executeStatusChange(suspendTarget, 'SUSPENDED')}
              disabled={suspending}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {suspending ? 'Suspending...' : 'Confirm Suspend'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Onboard New Client Modal */}
      <Dialog open={onboardOpen} onOpenChange={setOnboardOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0 rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Onboard New Client Owner
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Provision a new property owner account, license, and default bill/expense categories.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleOnboardSubmit}>
            <div className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Owner Full Name *</Label>
                  <Input
                    required
                    className="border-[#D4DCDF]"
                    value={onboardForm.name}
                    onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                    placeholder="e.g. Azizul Haque"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Workspace Name</Label>
                  <Input
                    className="border-[#D4DCDF]"
                    value={onboardForm.workspace_name}
                    onChange={(e) => setOnboardForm({ ...onboardForm, workspace_name: e.target.value })}
                    placeholder="e.g. GreenView Properties"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Email Address *</Label>
                  <Input
                    type="email"
                    required
                    className="border-[#D4DCDF]"
                    value={onboardForm.email}
                    onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                    placeholder="owner@company.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Phone</Label>
                  <Input
                    className="border-[#D4DCDF]"
                    value={onboardForm.phone}
                    onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                    placeholder="017XXXXXXXX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Temporary Password *</Label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    className="border-[#D4DCDF]"
                    value={onboardForm.password}
                    onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                    placeholder="Min 8 characters"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Billing Cycle</Label>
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
                    <SelectTrigger className="border-[#D4DCDF]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YEARLY">Yearly</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Setup Fee (৳)</Label>
                  <Input
                    type="number"
                    min="0"
                    className="border-[#D4DCDF]"
                    value={onboardForm.setup_fee_paid}
                    onChange={(e) => setOnboardForm({ ...onboardForm, setup_fee_paid: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Maint Fee (৳)</Label>
                  <Input
                    type="number"
                    min="0"
                    className="border-[#D4DCDF]"
                    value={onboardForm.maintenance_fee}
                    onChange={(e) => setOnboardForm({ ...onboardForm, maintenance_fee: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Max Units (∞)</Label>
                  <Input
                    type="number"
                    min="1"
                    className="border-[#D4DCDF]"
                    value={onboardForm.max_units}
                    onChange={(e) => setOnboardForm({ ...onboardForm, max_units: e.target.value })}
                    placeholder="Unlimited"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Expires At (Optional)</Label>
                  <Input
                    type="date"
                    className="border-[#D4DCDF]"
                    value={onboardForm.expires_at}
                    onChange={(e) => setOnboardForm({ ...onboardForm, expires_at: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Grace Days</Label>
                  <Input
                    type="number"
                    min="0"
                    className="border-[#D4DCDF]"
                    value={onboardForm.grace_days}
                    onChange={(e) => setOnboardForm({ ...onboardForm, grace_days: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Admin Notes</Label>
                <Textarea
                  rows={2}
                  className="border-[#D4DCDF]"
                  value={onboardForm.notes}
                  onChange={(e) => setOnboardForm({ ...onboardForm, notes: e.target.value })}
                  placeholder="Optional setup agreement notes..."
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5EAEB] text-[#334155]"
                onClick={() => setOnboardOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={onboardSubmitting}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
              >
                {onboardSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Provision Client
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit License Modal */}
      <Dialog open={!!editOwner} onOpenChange={(open) => !open && setEditOwner(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Edit Client License
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {editOwner?.workspace_name || editOwner?.name} ({editOwner?.email})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            <div className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Status</Label>
                  <Select
                    value={editForm.status}
                    onValueChange={(val) => setEditForm({ ...editForm, status: val })}
                  >
                    <SelectTrigger className="border-[#D4DCDF]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="GRACE">Grace</SelectItem>
                      <SelectItem value="READ_ONLY">Read-Only</SelectItem>
                      <SelectItem value="SUSPENDED">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Billing Cycle</Label>
                  <Select
                    value={editForm.billing_cycle}
                    onValueChange={(val) => setEditForm({ ...editForm, billing_cycle: val })}
                  >
                    <SelectTrigger className="border-[#D4DCDF]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YEARLY">Yearly</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Maintenance Fee (৳)</Label>
                  <Input
                    type="number"
                    min="0"
                    className="border-[#D4DCDF]"
                    value={editForm.maintenance_fee}
                    onChange={(e) => setEditForm({ ...editForm, maintenance_fee: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Max Units (Blank = ∞)</Label>
                  <Input
                    type="number"
                    min="1"
                    className="border-[#D4DCDF]"
                    value={editForm.max_units}
                    onChange={(e) => setEditForm({ ...editForm, max_units: e.target.value })}
                    placeholder="Unlimited"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Expires At</Label>
                  <Input
                    type="date"
                    className="border-[#D4DCDF]"
                    value={editForm.expires_at}
                    onChange={(e) => setEditForm({ ...editForm, expires_at: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] font-semibold text-[#0F172A]">Grace Days</Label>
                  <Input
                    type="number"
                    min="0"
                    className="border-[#D4DCDF]"
                    value={editForm.grace_days}
                    onChange={(e) => setEditForm({ ...editForm, grace_days: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Notes</Label>
                <Textarea
                  rows={2}
                  className="border-[#D4DCDF]"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-3.5 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5EAEB] text-[#334155]"
                onClick={() => setEditOwner(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={editSubmitting}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
              >
                {editSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Payment Modal */}
      <Dialog open={!!reviewPayment} onOpenChange={(open) => !open && setReviewPayment(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {reviewAction === 'APPROVE' ? 'Approve Renewal Payment' : 'Reject Renewal Payment'}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {reviewPayment?.workspace_name || reviewPayment?.owner_name} ·{' '}
              {formatMoney(reviewPayment?.amount)} ({reviewPayment?.billing_cycle}) · TrxID:{' '}
              <span className="font-mono font-semibold">{reviewPayment?.trx_id}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit}>
            <div className="px-6 py-4 space-y-4">
              {reviewAction === 'APPROVE' && (
                <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46]">
                  Approving will extend the owner&apos;s license by{' '}
                  <strong>{reviewPayment?.billing_cycle === 'MONTHLY' ? '1 month' : '1 year'}</strong>{' '}
                  and set status to <strong>Active</strong>.
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">Admin Note (Optional)</Label>
                <Textarea
                  rows={2}
                  className="border-[#D4DCDF]"
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={
                    reviewAction === 'APPROVE'
                      ? 'Verified in bKash merchant app...'
                      : 'Reason for rejection (e.g. TrxID not found)...'
                  }
                />
              </div>
            </div>
            <DialogFooter className="px-6 py-3.5 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E5EAEB] text-[#334155]"
                onClick={() => setReviewPayment(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reviewSubmitting}
                className={
                  reviewAction === 'APPROVE'
                    ? 'bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                    : 'bg-[#D63333] hover:bg-[#B91C1C] text-white'
                }
              >
                {reviewSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {reviewAction === 'APPROVE' ? 'Confirm Approval' : 'Confirm Rejection'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Global Super Admin Quick Search (Ctrl+K) */}
      <WorkspaceSearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        mode="super_admin"
        superAdminData={{
          owners,
          payments,
          onSwitchTab: (tab) => setActiveTab(tab),
          onOpenOnboard: () => setOnboardOpen(true),
          onRefresh: () => fetchAll(),
          onSelectOwner: (owner) => {
            setActiveTab('clients');
            setSearch(owner.workspace_name || owner.email || owner.name || '');
            setOwnerPage(1);
            openEditModal(owner);
          },
          onSelectRenewal: (payment) => {
            setActiveTab('renewals');
            setPaymentStatusFilter('ALL');
            setPaymentSearch(payment.trx_id || payment.workspace_name || '');
            setPaymentPage(1);
            if (payment.status === 'PENDING') {
              openReviewModal(payment, 'APPROVE');
            }
          },
        }}
      />
    </div>
  );
}
