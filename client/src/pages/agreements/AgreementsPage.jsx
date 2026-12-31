import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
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
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { formatDate, formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  FileText,
  UserCheck,
  Clock,
  CheckCircle2,
  Receipt,
  RefreshCw,
  Pencil,
  MoreHorizontal,
  ExternalLink,
  Trash2,
} from 'lucide-react';

export default function AgreementsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId } = useBuildingScope();
  const canDeleteAgreement = user?.role === 'OWNER' || hasPermission('agreement.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [agreements, setAgreements] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingAgreement, setDeletingAgreement] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || 'ACTIVE';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchAgreements = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        building_id: selectedBuildingId !== 'ALL' ? selectedBuildingId : undefined,
      };

      const res = await api.get('/agreements', { params });
      setAgreements(res.data || []);
      setMeta(res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      console.error('Failed to load agreements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgreements();
  }, [search, statusFilter, page, selectedBuildingId]);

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

  const handleDeleteAgreement = async () => {
    if (!deletingAgreement) return;
    setDeleting(true);
    try {
      await api.delete(`/agreements/${deletingAgreement.id}`);
      setDeleteAlertOpen(false);
      setDeletingAgreement(null);
      fetchAgreements();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete agreement');
    } finally {
      setDeleting(false);
    }
  };

  const kpis = useMemo(() => {
    const activeCount = agreements.filter((a) => a.status === 'ACTIVE').length;
    const expiringCount = agreements.filter((a) => {
      const d = Number(a.days_until_expiry);
      return a.status === 'ACTIVE' && d >= 0 && d <= 30;
    }).length;
    const monthlyRent = agreements
      .filter((a) => a.status === 'ACTIVE')
      .reduce((sum, a) => sum + (Number(a.monthly_rent) || 0), 0);
    return {
      total: meta.total || agreements.length,
      activeCount,
      expiringCount,
      monthlyRent,
    };
  }, [agreements, meta.total]);

  const columns = [
    { key: 'id', label: 'AGREEMENT ID' },
    { key: 'tenant', label: 'TENANT' },
    { key: 'unit', label: 'UNIT & BUILDING' },
    { key: 'rent', label: 'MONTHLY RENT' },
    { key: 'term', label: 'LEASE TERM' },
    { key: 'due_day', label: 'DUE DAY' },
    { key: 'status', label: 'STATUS' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="AGREEMENTS IN VIEW"
          value={kpis.total}
          subtitle="Filtered lease contracts"
          icon={FileText}
          accent="teal"
        />
        <KpiCard
          label="ACTIVE LEASES"
          value={kpis.activeCount}
          subtitle="Current page active contracts"
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label="EXPIRING (30 DAYS)"
          value={kpis.expiringCount}
          subtitle="Require renewal review"
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label="SCHEDULED RENT"
          value={formatMoney(kpis.monthlyRent)}
          subtitle="Monthly base rent on page"
          icon={Receipt}
          accent="blue"
        />
      </div>

      {/* Agreements Table */}
      <DataTableShell
        primaryAction={{
          label: 'Move-In wizard',
          icon: UserCheck,
          onClick: () => navigate('/move-in'),
        }}
        secondaryActions={[
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchAgreements,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => updateParam('search', val)}
        searchPlaceholder="Search AGR-ID, tenant, unit #, building..."
        filters={
          <select
            value={statusFilter}
            onChange={(e) => updateParam('status', e.target.value)}
            className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active Leases</option>
            <option value="EXPIRED">Expired</option>
            <option value="TERMINATED">Terminated</option>
          </select>
        }
        columns={columns}
        isEmpty={!loading && agreements.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No lease agreements found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              No active or historical contracts match your filter criteria.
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
            <td colSpan={8} className="px-5 py-8 text-center text-[#475569]">
              Loading agreements...
            </td>
          </tr>
        ) : (
          agreements.map((a) => {
            const daysLeft = Number(a.days_until_expiry);
            const isExpiringSoon = a.status === 'ACTIVE' && daysLeft <= 30 && daysLeft >= 0;

            return (
              <tr
                key={a.id}
                onClick={() => navigate(`/agreements/${a.id}`)}
                className="hover:bg-[#F8FAFB] transition-colors cursor-pointer"
              >
                <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {formatEntityId('agreement', a.id)}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{a.tenant_name}</div>
                  <div className="text-[11px] text-[#475569] tabular-nums mt-0.5">
                    {a.tenant_phone}
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#0F172A]">
                    Unit {a.unit_no} · Floor {a.floor_no}
                  </div>
                  <div className="text-[11px] text-[#475569]">{a.building_name}</div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-bold text-[#0F172A] tabular-nums">
                    {formatMoney(a.monthly_rent)}
                  </div>
                  {Number(a.service_charge) > 0 && (
                    <div className="text-[11px] text-[#475569] tabular-nums">
                      + {formatMoney(a.service_charge)} svc
                    </div>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[11.5px] text-[#334155]">
                  <div>
                    {formatDate(a.start_date)} → {formatDate(a.end_date)}
                  </div>
                  {isExpiringSoon && (
                    <span className="text-[11px] text-[#D97706] font-semibold inline-flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" /> Expires in {daysLeft} days
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[11.5px] text-[#475569] tabular-nums">
                  Day {a.due_day}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={a.status} />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/agreements/${a.id}`)}
                      title="Inspect Agreement"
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
                        <DropdownMenuItem asChild>
                          <Link to={`/agreements/${a.id}`} className="gap-2 cursor-pointer text-xs">
                            <ExternalLink className="h-3.5 w-3.5" /> View Agreement
                          </Link>
                        </DropdownMenuItem>
                        {canDeleteAgreement && (
                          <DropdownMenuItem
                            onClick={() => {
                              setDeletingAgreement(a);
                              setDeleteAlertOpen(true);
                            }}
                            className="gap-2 cursor-pointer text-xs text-[#D63333] font-medium"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Agreement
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

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lease Agreement?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this lease agreement for Unit{' '}
              <span className="font-semibold text-foreground">{deletingAgreement?.unit_no}</span> (
              {deletingAgreement?.tenant_name})?
              Agreements with generated invoices cannot be deleted. If deleted, the unit status reverts to VACANT.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAgreement}
              disabled={deleting}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deleting ? 'Deleting...' : 'Delete Agreement'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
