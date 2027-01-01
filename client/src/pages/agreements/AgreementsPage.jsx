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
  DropdownMenuSeparator,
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
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { formatDate, formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  FileText,
  UserPlus,
  Clock,
  CheckCircle2,
  Receipt,
  RefreshCw,
  MoreHorizontal,
  ExternalLink,
  Trash2,
  ChevronRight,
} from 'lucide-react';

export default function AgreementsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const canManageAgreement = user?.role === 'OWNER' || hasPermission('agreement.manage');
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
    if (val === undefined || val === null || val === '') {
      next.delete(key);
    } else {
      next.set(key, val);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const handleDeleteAgreement = async () => {
    if (!deletingAgreement) return;
    setDeleting(true);
    try {
      await api.delete(`/agreements/${deletingAgreement.id}`);
      toast.success(isBn ? 'ভাড়া চুক্তি ডিলিট হয়েছে' : 'Agreement deleted');
      setDeleteAlertOpen(false);
      setDeletingAgreement(null);
      fetchAgreements();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'চুক্তি ডিলিট করা যায়নি' : 'Failed to delete agreement')
      );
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

  const statusTabs = [
    {
      key: 'ACTIVE',
      label: isBn ? 'সচল চুক্তি' : 'Active',
      dot: 'bg-emerald-500',
      activeCls: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      key: 'ALL',
      label: isBn ? 'সব চুক্তি' : 'All',
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'EXPIRED',
      label: isBn ? 'মেয়াদোত্তীর্ণ' : 'Expired',
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
    {
      key: 'TERMINATED',
      label: isBn ? 'বাতিল / শেষ' : 'Ended',
      dot: 'bg-rose-500',
      activeCls: 'bg-rose-600 text-white border-rose-600',
    },
  ];

  const columns = [
    { key: 'id', label: isBn ? 'চুক্তি আইডি' : 'Agreement ID' },
    { key: 'tenant', label: isBn ? 'ভাড়াটিয়া' : 'Tenant' },
    { key: 'unit', label: isBn ? 'ফ্ল্যাট ও ভবন' : 'Flat & Building' },
    { key: 'rent', label: isBn ? 'মাসিক ভাড়া' : 'Monthly Rent' },
    { key: 'term', label: isBn ? 'মেয়াদ' : 'Lease Term' },
    { key: 'due_day', label: isBn ? 'বিল তারিখ' : 'Due Day' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট চুক্তি' : 'Agreements'}
          value={kpis.total}
          subtitle={isBn ? 'ফিল্টার অনুযায়ী তালিকা' : 'Matching current filter'}
          icon={FileText}
          accent="teal"
          highlight
        />
        <KpiCard
          label={isBn ? 'সচল চুক্তি' : 'Active Leases'}
          value={kpis.activeCount}
          subtitle={isBn ? 'চলমান ভাড়াটিয়া চুক্তি' : 'Currently running'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? '৩০ দিনে মেয়াদ শেষ' : 'Expiring (30 Days)'}
          value={kpis.expiringCount}
          subtitle={isBn ? 'নবায়নের জন্য দেখুন' : 'Needs renewal review'}
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label={isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}
          value={formatMoney(kpis.monthlyRent)}
          subtitle={isBn ? 'সচল চুক্তির মূল ভাড়া' : 'Active base rent total'}
          icon={Receipt}
          accent="blue"
        />
      </div>

      {/* Agreements Table */}
      <DataTableShell
        primaryAction={
          canManageAgreement
            ? {
                label: isBn ? 'নতুন মুভ-ইন' : 'New Move-In',
                icon: UserPlus,
                onClick: () => navigate('/move-in'),
              }
            : undefined
        }
        secondaryActions={[
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchAgreements,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => updateParam('search', val)}
        searchPlaceholder={
          isBn ? 'চুক্তি আইডি, ভাড়াটিয়া বা ফ্ল্যাট খুঁজুন...' : 'Search ID, tenant, flat, building...'
        }
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => updateParam('status', tab.key)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors ${
                    active
                      ? tab.activeCls
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        }
        columns={columns}
        isEmpty={!loading && agreements.length === 0}
        emptyState={
          <div className="py-8">
            <p className="font-semibold text-[14px] text-[#0F172A]">
              {isBn ? 'কোনো ভাড়া চুক্তি পাওয়া যায়নি' : 'No agreements found'}
            </p>
            <p className="text-[13px] text-[#64748B] mt-1">
              {isBn
                ? 'নতুন ভাড়াটিয়া তুলতে "নতুন মুভ-ইন" বাটনে ক্লিক করুন।'
                : 'Click "New Move-In" to create a lease agreement for a vacant flat.'}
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
            <td colSpan={8} className="px-5 py-8 text-center text-[13.5px] text-[#64748B]">
              {isBn ? 'ভাড়া চুক্তি লোড হচ্ছে...' : 'Loading agreements...'}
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
                className="hover:bg-[#F8FAFC] transition-colors cursor-pointer text-[13.5px]"
              >
                <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                  {formatEntityId('agreement', a.id)}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{a.tenant_name}</div>
                  <div className="text-[12px] text-[#64748B] tabular-nums mt-0.5">
                    {a.tenant_phone}
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">
                    {isBn ? `ফ্ল্যাট ${a.unit_no}` : `Flat ${a.unit_no}`} ·{' '}
                    {isBn ? `${a.floor_no} তলা` : `Floor ${a.floor_no}`}
                  </div>
                  <div className="text-[12px] text-[#64748B]">{a.building_name}</div>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <div className="font-bold text-[#0F172A] tabular-nums">
                    {formatMoney(a.monthly_rent)}
                  </div>
                  {Number(a.service_charge) > 0 && (
                    <div className="text-[12px] text-[#64748B] tabular-nums">
                      + {formatMoney(a.service_charge)} {isBn ? 'সার্ভিস' : 'service'}
                    </div>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[12.5px] text-[#334155] whitespace-nowrap">
                  <div>
                    {formatDate(a.start_date)} → {formatDate(a.end_date)}
                  </div>
                  {isExpiringSoon && (
                    <span className="text-[11.5px] text-[#D97706] font-semibold inline-flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" />{' '}
                      {isBn ? `${daysLeft} দিন বাকি` : `Ends in ${daysLeft}d`}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                  {isBn ? `${a.due_day} তারিখ` : `Day ${a.due_day}`}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <StatusBadge
                    status={a.status}
                    label={
                      a.status === 'ACTIVE'
                        ? isBn
                          ? 'সচল'
                          : 'Active'
                        : a.status === 'EXPIRED'
                          ? isBn
                            ? 'মেয়াদোত্তীর্ণ'
                            : 'Expired'
                          : a.status === 'TERMINATED'
                            ? isBn
                              ? 'সমাপ্ত'
                              : 'Ended'
                            : a.status
                    }
                  />
                </td>
                <td
                  className="px-5 py-3.5 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/agreements/${a.id}`)}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1] text-[12.5px] font-semibold text-[#0F766E] transition-colors"
                    >
                      {isBn ? 'খুলুন' : 'Open'} <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          title={isBn ? 'আরও অপশন' : 'More actions'}
                          className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 rounded-xl border-[#E2E8F0] shadow-lg">
                        <DropdownMenuItem asChild>
                          <Link
                            to={`/agreements/${a.id}`}
                            className="gap-2 cursor-pointer text-[13px] rounded-lg"
                          >
                            <ExternalLink className="h-4 w-4 text-[#64748B]" />{' '}
                            {isBn ? 'বিস্তারিত দেখুন' : 'View Agreement'}
                          </Link>
                        </DropdownMenuItem>
                        {canManageAgreement && (
                          <>
                            <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                            <DropdownMenuItem
                              onClick={() => {
                                setDeletingAgreement(a);
                                setDeleteAlertOpen(true);
                              }}
                              className="gap-2 cursor-pointer text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-700 rounded-lg"
                            >
                              <Trash2 className="h-4 w-4" />{' '}
                              {isBn ? 'চুক্তি ডিলিট করুন' : 'Delete Agreement'}
                            </DropdownMenuItem>
                          </>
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
            <AlertDialogTitle>
              {isBn ? 'ভাড়া চুক্তি ডিলিট করবেন?' : 'Delete lease agreement?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত ফ্ল্যাট{' '}
                  <span className="font-semibold text-foreground">{deletingAgreement?.unit_no}</span> (
                  {deletingAgreement?.tenant_name})-এর চুক্তিটি ডিলিট করতে চান? বিল তৈরি হয়ে থাকলে ডিলিট করা যাবে না।
                </>
              ) : (
                <>
                  Are you sure you want to permanently delete this agreement for Flat{' '}
                  <span className="font-semibold text-foreground">{deletingAgreement?.unit_no}</span> (
                  {deletingAgreement?.tenant_name})? Agreements with generated bills cannot be deleted.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{isBn ? 'বাতিল' : 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAgreement}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting
                ? isBn
                  ? 'ডিলিট হচ্ছে...'
                  : 'Deleting...'
                : isBn
                  ? 'ডিলিট করুন'
                  : 'Delete Agreement'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
