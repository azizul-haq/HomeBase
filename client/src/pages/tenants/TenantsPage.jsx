import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import TenantInviteModal from '@/components/tenants/TenantInviteModal';
import TenantVerificationModal from '@/components/tenants/TenantVerificationModal';
import WorkspaceJoinShare from '@/components/common/WorkspaceJoinShare';
import { toast } from 'sonner';
import {
  Users,
  UserPlus,
  UserCheck,
  FileText,
  UserMinus,
  RefreshCw,
  Pencil,
  MoreHorizontal,
  ExternalLink,
  ShieldCheck,
  Mail,
  Trash2,
  QrCode,
  Loader2,
} from 'lucide-react';

export default function TenantsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId } = useBuildingScope();
  const canDeleteTenant = user?.role === 'OWNER' || hasPermission('tenant.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [tenants, setTenants] = useState([]);
  const [allTenantsForKpi, setAllTenantsForKpi] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [selectedForVerification, setSelectedForVerification] = useState(null);

  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingTenant, setDeletingTenant] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [shareJoinOpen, setShareJoinOpen] = useState(false);
  const [loadingJoinInfo, setLoadingJoinInfo] = useState(false);
  const [joinInfo, setJoinInfo] = useState(null);

  const handleOpenShareJoin = async () => {
    setShareJoinOpen(true);
    if (joinInfo) return;
    try {
      setLoadingJoinInfo(true);
      const res = await api.get('/license/me');
      setJoinInfo({
        join_code: res.data?.license?.join_code || '',
        workspace_name: res.data?.license?.workspace_name || '',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load Workspace Join Code');
    } finally {
      setLoadingJoinInfo(false);
    }
  };

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || 'ALL';
  const verifiedFilter = searchParams.get('nid_verified') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const bId = selectedBuildingId !== 'ALL' ? selectedBuildingId : undefined;
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        nid_verified: verifiedFilter !== 'ALL' ? verifiedFilter : undefined,
        building_id: bId,
      };

      const [res, kpiRes] = await Promise.allSettled([
        api.get('/tenants', { params }),
        api.get('/tenants', { params: { page: 1, limit: 200, building_id: bId } }),
      ]);

      if (res.status === 'fulfilled') {
        setTenants(res.value.data || []);
        setMeta(res.value.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      }
      if (kpiRes.status === 'fulfilled') {
        setAllTenantsForKpi(kpiRes.value.data || []);
      }
    } catch (err) {
      console.error('Failed to load tenants:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, [search, statusFilter, verifiedFilter, page, selectedBuildingId]);

  const handleDeleteTenant = async () => {
    if (!deletingTenant) return;
    setDeleting(true);
    try {
      await api.delete(`/tenants/${deletingTenant.id}`);
      setDeleteAlertOpen(false);
      setDeletingTenant(null);
      fetchTenants();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete tenant');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenInvite = (tenant) => {
    setSelectedTenant(tenant);
    setInviteModalOpen(true);
  };

  const handleOpenVerification = (tenant) => {
    setSelectedForVerification(tenant);
    setVerifyModalOpen(true);
  };

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val === undefined || val === null || val === '' || val === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, val);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const kpis = useMemo(() => {
    const list = allTenantsForKpi;
    const active = list.filter((t) => String(t.status || '').toUpperCase() === 'ACTIVE').length;
    const pendingKyc = list.filter(
      (t) => String(t.status || '').toUpperCase() === 'PENDING'
    ).length;
    const withUnits = list.filter((t) => Boolean(t.unit_no)).length;
    const former = list.filter((t) => String(t.status || '').toUpperCase() === 'FORMER').length;
    return { active, pendingKyc, withUnits, former };
  }, [allTenantsForKpi]);

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'tenant', label: 'TENANT & UNIT' },
    { key: 'phone', label: 'PHONE' },
    { key: 'nid_kyc', label: 'NID / KYC' },
    { key: 'portal', label: 'PORTAL' },
    { key: 'status', label: 'STATUS' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="CURRENT RESIDENTS"
          value={kpis.active}
          subtitle="Active verified tenants in portfolio"
          icon={Users}
          accent="emerald"
        />
        <KpiCard
          label="PENDING KYC"
          value={kpis.pendingKyc}
          subtitle="Awaiting NID verification"
          icon={UserCheck}
          accent="amber"
        />
        <KpiCard
          label="ACTIVE AGREEMENTS"
          value={kpis.withUnits}
          subtitle="Residents assigned to units"
          icon={FileText}
          accent="blue"
        />
        <KpiCard
          label="FORMER RESIDENTS"
          value={kpis.former}
          subtitle="Archived records with ledger"
          icon={UserMinus}
          accent="purple"
        />
      </div>

      {/* Tenants Table */}
      <DataTableShell
        primaryAction={{
          label: 'New tenant',
          icon: UserPlus,
          onClick: () => navigate('/tenants/new'),
        }}
        secondaryActions={[
          {
            label: 'Share Join Link / QR',
            icon: QrCode,
            iconClassName: 'text-[#147A6E]',
            onClick: handleOpenShareJoin,
          },
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchTenants,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => updateParam('search', val)}
        searchPlaceholder="Search by name, phone, NID..."
        filters={
          <>
            <select
              value={statusFilter}
              onChange={(e) => updateParam('status', e.target.value)}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending Verification</option>
              <option value="REJECTED">Rejected</option>
              <option value="FORMER">Former</option>
            </select>

            <select
              value={verifiedFilter}
              onChange={(e) => updateParam('nid_verified', e.target.value)}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="ALL">All verification</option>
              <option value="true">NID Verified</option>
              <option value="false">Pending KYC</option>
            </select>
          </>
        }
        columns={columns}
        isEmpty={!loading && tenants.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No tenants found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              No tenant profiles matched your search or filters.
            </p>
          </div>
        }
        pagination={{
          from: meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1,
          to: Math.min(meta.page * meta.limit, meta.total),
          total: meta.total,
          page: meta.page,
          totalPages: meta.totalPages || 1,
          onPageChange: (p) => updateParam('page', String(p)),
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
              Loading tenants...
            </td>
          </tr>
        ) : (
          tenants.map((t) => {
            const tenCode = `TEN-${String(t.id).padStart(4, '0')}`;
            const kycStatus =
              t.status === 'REJECTED'
                ? 'REJECTED'
                : t.nid_verified
                  ? 'NID_VERIFIED'
                  : 'PENDING_KYC';

            return (
              <tr
                key={t.id}
                onClick={() => navigate(`/tenants/${t.id}`)}
                className="hover:bg-[#F8FAFB] transition-colors cursor-pointer"
              >
                <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {tenCode}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{t.full_name}</div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    {t.unit_no
                      ? `${t.building_name || ''} #${t.unit_no}`
                      : t.building_name
                        ? `Applied: ${t.building_name}`
                        : t.email || 'No unit assigned'}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#334155] tabular-nums whitespace-nowrap">
                  {t.phone || '—'}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={kycStatus} />
                </td>
                <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                  {t.user_id ? (
                    <StatusBadge status="ACTIVE" label="Portal Active" />
                  ) : t.invite_status === 'PENDING' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                    >
                      Invited (View)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="text-[11px] font-semibold text-[#0F766E] hover:underline"
                    >
                      + Invite
                    </button>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={t.status || 'ACTIVE'} />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/tenants/${t.id}`)}
                      title="View tenant profile"
                      className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F0F9FF] hover:border-[#BAE6FD] flex items-center justify-center text-[#0284C7] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          title="More actions"
                          className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] flex items-center justify-center text-[#475569] transition-colors"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => navigate(`/tenants/${t.id}`)}
                          className="gap-2 cursor-pointer text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View Full Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleOpenVerification(t)}
                          className="gap-2 cursor-pointer text-xs text-[#059669] font-medium"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" /> Validate & Verify
                        </DropdownMenuItem>
                        {!t.user_id && (
                          <DropdownMenuItem
                            onClick={() => handleOpenInvite(t)}
                            className="gap-2 cursor-pointer text-xs text-[#0F766E] font-medium"
                          >
                            <Mail className="h-3.5 w-3.5" />{' '}
                            {t.invite_token ? 'Resend Portal Link' : 'Invite to Portal'}
                          </DropdownMenuItem>
                        )}
                        {canDeleteTenant && (
                          <DropdownMenuItem
                            onClick={() => {
                              setDeletingTenant(t);
                              setDeleteAlertOpen(true);
                            }}
                            className="gap-2 cursor-pointer text-xs text-[#D63333] font-medium"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Tenant
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </DataTableShell>

      <TenantInviteModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        tenant={selectedTenant}
        onInviteSuccess={fetchTenants}
      />

      <TenantVerificationModal
        open={verifyModalOpen}
        onOpenChange={setVerifyModalOpen}
        tenant={selectedForVerification}
        onSuccess={fetchTenants}
      />

      <Dialog open={shareJoinOpen} onOpenChange={setShareJoinOpen}>
        <DialogContent className="max-w-md rounded-[14px]">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-bold text-[#0F172A] flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#147A6E]" />
              Share Resident Join Link / QR
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Prospective tenants scanning this code will only see buildings in your workspace.
            </DialogDescription>
          </DialogHeader>
          {loadingJoinInfo ? (
            <div className="py-10 flex items-center justify-center text-xs text-[#475569] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#147A6E]" />
              Loading workspace join code...
            </div>
          ) : (
            <WorkspaceJoinShare
              joinCode={joinInfo?.join_code}
              workspaceName={joinInfo?.workspace_name}
              compact
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tenant Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">{deletingTenant?.full_name}</span>?
              If this tenant has existing tenancy or invoice records, their profile will be archived safely.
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
    </div>
  );
}
