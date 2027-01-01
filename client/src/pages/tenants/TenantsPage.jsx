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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { getDocumentUrl } from '@/lib/utils';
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
  MoreHorizontal,
  ExternalLink,
  ShieldCheck,
  Mail,
  Trash2,
  QrCode,
  Loader2,
  Phone,
  MessageCircle,
  ChevronRight,
  Home,
} from 'lucide-react';

const AVATAR_TONES = [
  'bg-teal-50 text-teal-700 border border-teal-200/70',
  'bg-blue-50 text-blue-700 border border-blue-200/70',
  'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
  'bg-amber-50 text-amber-800 border border-amber-200/70',
  'bg-violet-50 text-violet-700 border border-violet-200/70',
];

function buildWhatsAppLink(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  let normalized = digits;
  if (digits.startsWith('01') && digits.length === 11) normalized = `88${digits}`;
  else if (digits.startsWith('1') && digits.length === 10) normalized = `880${digits}`;
  return `https://wa.me/${normalized}`;
}

export default function TenantsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const canDeleteTenant = user?.role === 'OWNER' || hasPermission('tenant.manage');
  const canMoveIn = user?.role === 'OWNER' || hasPermission('agreement.manage');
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
      toast.error(err.message || (isBn ? 'জয়েন কোড লোড করা যায়নি' : 'Failed to load Join Code'));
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
      toast.success(isBn ? 'ভাড়াটিয়ার রেকর্ড ডিলিট হয়েছে' : 'Tenant record deleted');
      setDeleteAlertOpen(false);
      setDeletingTenant(null);
      fetchTenants();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'ভাড়াটিয়া ডিলিট করা যায়নি' : 'Failed to delete tenant')
      );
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
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const applyFilterTab = (tabKey) => {
    const next = new URLSearchParams(searchParams);
    next.delete('status');
    next.delete('nid_verified');
    if (tabKey === 'ACTIVE') next.set('status', 'ACTIVE');
    else if (tabKey === 'PENDING') next.set('status', 'PENDING');
    else if (tabKey === 'UNVERIFIED') next.set('nid_verified', 'false');
    else if (tabKey === 'FORMER') next.set('status', 'FORMER');
    next.set('page', '1');
    setSearchParams(next);
  };

  const activeTabKey = useMemo(() => {
    if (verifiedFilter === 'false') return 'UNVERIFIED';
    if (statusFilter === 'ACTIVE') return 'ACTIVE';
    if (statusFilter === 'PENDING') return 'PENDING';
    if (statusFilter === 'FORMER') return 'FORMER';
    return 'ALL';
  }, [statusFilter, verifiedFilter]);

  const kpis = useMemo(() => {
    const list = allTenantsForKpi;
    const total = list.length;
    const active = list.filter((t) => String(t.status || '').toUpperCase() === 'ACTIVE').length;
    const unverified = list.filter(
      (t) =>
        !t.nid_verified &&
        !['REJECTED', 'FORMER'].includes(String(t.status || '').toUpperCase())
    ).length;
    const withUnits = list.filter((t) => Boolean(t.unit_no)).length;
    const former = list.filter((t) => String(t.status || '').toUpperCase() === 'FORMER').length;
    return { total, active, unverified, withUnits, former };
  }, [allTenantsForKpi]);

  const filterTabs = [
    {
      key: 'ALL',
      label: isBn ? 'সব ভাড়াটিয়া' : 'All',
      count: kpis.total,
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'ACTIVE',
      label: isBn ? 'সচল' : 'Active',
      count: kpis.active,
      dot: 'bg-emerald-500',
      activeCls: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      key: 'UNVERIFIED',
      label: isBn ? 'NID যাচাই বাকি' : 'NID Pending',
      count: kpis.unverified,
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
    {
      key: 'FORMER',
      label: isBn ? 'সাবেক' : 'Former',
      count: kpis.former,
      dot: 'bg-slate-400',
      activeCls: 'bg-slate-600 text-white border-slate-600',
    },
  ];

  const columns = [
    { key: 'tenant', label: isBn ? 'ভাড়াটিয়া ও ফ্ল্যাট' : 'Tenant & Flat' },
    { key: 'phone', label: isBn ? 'মোবাইল' : 'Phone' },
    { key: 'nid_check', label: isBn ? 'NID যাচাই' : 'NID Check' },
    { key: 'portal', label: isBn ? 'পোর্টাল' : 'Portal' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4 Clean Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'সচল ভাড়াটিয়া' : 'Active Tenants'}
          value={kpis.active}
          subtitle={isBn ? `মোট ${kpis.total} জনের মধ্যে` : `of ${kpis.total} total records`}
          icon={Users}
          accent="emerald"
          highlight
        />
        <KpiCard
          label={isBn ? 'NID যাচাই বাকি' : 'Pending NID Check'}
          value={kpis.unverified}
          subtitle={isBn ? 'NID অনুমোদন প্রয়োজন' : 'Needs ID verification'}
          icon={UserCheck}
          accent="amber"
        />
        <KpiCard
          label={isBn ? 'বরাদ্দকৃত ফ্ল্যাট' : 'Assigned to Flats'}
          value={kpis.withUnits}
          subtitle={isBn ? 'সচল ভাড়া চুক্তিসহ' : 'With active leases'}
          icon={FileText}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'সাবেক ভাড়াটিয়া' : 'Former Tenants'}
          value={kpis.former}
          subtitle={isBn ? 'পুরনো রেকর্ড সংরক্ষিত' : 'Past residents'}
          icon={UserMinus}
          accent="teal"
        />
      </div>

      {/* Tenants Table */}
      <DataTableShell
        primaryAction={{
          label: isBn ? 'নতুন ভাড়াটিয়া' : 'Add Tenant',
          icon: UserPlus,
          onClick: () => navigate('/tenants/new'),
        }}
        secondaryActions={[
          ...(canMoveIn
            ? [
                {
                  label: isBn ? 'নতুন মুভ-ইন' : 'New Move-In',
                  icon: Home,
                  onClick: () => navigate('/move-in'),
                },
              ]
            : []),
          {
            label: isBn ? 'জয়েন QR শেয়ার' : 'Join Link / QR',
            icon: QrCode,
            iconClassName: 'text-[#0F766E]',
            onClick: handleOpenShareJoin,
          },
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchTenants,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => updateParam('search', val)}
        searchPlaceholder={
          isBn ? 'নাম, মোবাইল বা NID নম্বর খুঁজুন...' : 'Search by name, phone, NID...'
        }
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = activeTabKey === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => applyFilterTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors ${
                    active
                      ? tab.activeCls
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
                  <span>{tab.label}</span>
                  <span className="tabular-nums opacity-85">({tab.count})</span>
                </button>
              );
            })}
          </div>
        }
        columns={columns}
        isEmpty={!loading && tenants.length === 0}
        emptyState={
          <div className="py-8">
            <p className="font-semibold text-[14px] text-[#0F172A]">
              {isBn ? 'কোনো ভাড়াটিয়া পাওয়া যায়নি' : 'No tenants found'}
            </p>
            <p className="text-[13px] text-[#64748B] mt-1">
              {isBn
                ? 'আপনার সার্চ বা ফিল্টারের সাথে কোনো ভাড়াটিয়া মিলেনি।'
                : 'No tenant profiles matched your search or filter.'}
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
            <td colSpan={6} className="px-5 py-8 text-center text-[13.5px] text-[#64748B]">
              {isBn ? 'ভাড়াটিয়ার তালিকা লোড হচ্ছে...' : 'Loading tenants...'}
            </td>
          </tr>
        ) : (
          tenants.map((t, idx) => {
            const tenCode = `TEN-${String(t.id).padStart(4, '0')}`;
            const waUrl = buildWhatsAppLink(t.phone);
            const initials = String(t.full_name || 'T')
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0])
              .join('')
              .toUpperCase();

            return (
              <tr
                key={t.id}
                onClick={() => navigate(`/tenants/${t.id}`)}
                className="hover:bg-[#F8FAFC] transition-colors cursor-pointer text-[13.5px]"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    {t.photo_url ? (
                      <img
                        src={getDocumentUrl(t.photo_url)}
                        alt={t.full_name}
                        className="h-9 w-9 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                      />
                    ) : (
                      <span
                        className={`h-9 w-9 rounded-full text-[12px] font-bold flex items-center justify-center shrink-0 ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] truncate">{t.full_name}</div>
                      <div className="text-[12px] text-[#64748B] mt-0.5 truncate">
                        {t.unit_no
                          ? `${isBn ? 'ফ্ল্যাট' : 'Flat'} ${t.unit_no}${t.building_name ? ` · ${t.building_name}` : ''}`
                          : t.building_name
                            ? `${isBn ? 'আবেদন:' : 'Applied:'} ${t.building_name}`
                            : tenCode}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#334155] font-medium tabular-nums whitespace-nowrap">
                  {t.phone || '—'}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <StatusBadge
                    status={
                      t.status === 'REJECTED'
                        ? 'REJECTED'
                        : t.nid_verified
                          ? 'ACTIVE'
                          : 'PENDING'
                    }
                    label={
                      t.status === 'REJECTED'
                        ? isBn
                          ? 'বাতিল'
                          : 'Rejected'
                        : t.nid_verified
                          ? isBn
                            ? 'NID যাচাইকৃত'
                            : 'NID Verified'
                          : isBn
                            ? 'যাচাই বাকি'
                            : 'Pending'
                    }
                  />
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                  {t.user_id ? (
                    <StatusBadge
                      status="ACTIVE"
                      label={isBn ? 'পোর্টাল চালু' : 'Active'}
                    />
                  ) : t.invite_status === 'PENDING' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="text-[12.5px] font-semibold text-blue-600 hover:underline"
                    >
                      {isBn ? 'আমন্ত্রণ পাঠানো' : 'Invited'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="text-[12.5px] font-semibold text-[#0F766E] hover:underline"
                    >
                      + {isBn ? 'আমন্ত্রণ' : 'Invite'}
                    </button>
                  )}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <StatusBadge
                    status={t.status || 'ACTIVE'}
                    label={
                      t.status === 'ACTIVE'
                        ? isBn
                          ? 'সচল'
                          : 'Active'
                        : t.status === 'PENDING'
                          ? isBn
                            ? 'অপেক্ষমাণ'
                            : 'Pending'
                          : t.status === 'FORMER'
                            ? isBn
                              ? 'সাবেক'
                              : 'Former'
                            : t.status === 'REJECTED'
                              ? isBn
                                ? 'বাতিল'
                                : 'Rejected'
                              : t.status
                    }
                  />
                </td>
                <td
                  className="px-5 py-3.5 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {t.phone && (
                      <a
                        href={`tel:${t.phone}`}
                        title={isBn ? 'কল করুন' : 'Call'}
                        className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp"
                        className="h-8 w-8 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-700 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/tenants/${t.id}`)}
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
                        <DropdownMenuItem
                          onClick={() => navigate(`/tenants/${t.id}`)}
                          className="gap-2 cursor-pointer text-[13px] rounded-lg"
                        >
                          <ExternalLink className="h-4 w-4 text-[#64748B]" />
                          {isBn ? 'সম্পূর্ণ প্রোফাইল' : 'View Profile'}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleOpenVerification(t)}
                          className="gap-2 cursor-pointer text-[13px] text-emerald-700 font-medium rounded-lg"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          {isBn ? 'NID যাচাই করুন' : 'Verify NID'}
                        </DropdownMenuItem>
                        {!t.user_id && (
                          <DropdownMenuItem
                            onClick={() => handleOpenInvite(t)}
                            className="gap-2 cursor-pointer text-[13px] rounded-lg"
                          >
                            <Mail className="h-4 w-4 text-blue-600" />
                            {t.invite_token
                              ? isBn
                                ? 'লিংক আবার পাঠান'
                                : 'Resend Portal Link'
                              : isBn
                                ? 'পোর্টালে আমন্ত্রণ'
                                : 'Invite to Portal'}
                          </DropdownMenuItem>
                        )}
                        {canDeleteTenant && (
                          <>
                            <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                            <DropdownMenuItem
                              onClick={() => {
                                setDeletingTenant(t);
                                setDeleteAlertOpen(true);
                              }}
                              className="gap-2 cursor-pointer text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-700 rounded-lg"
                            >
                              <Trash2 className="h-4 w-4" />
                              {isBn ? 'ডিলিট করুন' : 'Delete Tenant'}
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
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-bold text-[#0F172A] flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#0F766E]" />
              {isBn ? 'ভাড়াটিয়া জয়েন লিংক / QR' : 'Share Tenant Join Link / QR'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? 'এই কোড স্ক্যান করে নতুন ভাড়াটিয়া সরাসরি আপনার ভবনে আবেদন করতে পারবেন।'
                : 'New tenants scanning this code will only see buildings in your workspace.'}
            </DialogDescription>
          </DialogHeader>
          {loadingJoinInfo ? (
            <div className="py-10 flex items-center justify-center text-[13px] text-[#64748B] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
              {isBn ? 'জয়েন কোড লোড হচ্ছে...' : 'Loading join code...'}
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
            <AlertDialogTitle>
              {isBn ? 'ভাড়াটিয়ার রেকর্ড ডিলিট করবেন?' : 'Delete tenant record?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত <span className="font-semibold text-foreground">{deletingTenant?.full_name}</span>-কে ডিলিট করতে চান? পুরনো বিল বা চুক্তি থাকলে রেকর্ড নিরাপদে আর্কাইভ হয়ে থাকবে।
                </>
              ) : (
                <>
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-foreground">{deletingTenant?.full_name}</span>?
                  If this tenant has existing leases or bills, their record will be archived safely.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{isBn ? 'বাতিল' : 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTenant}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting
                ? isBn
                  ? 'ডিলিট হচ্ছে...'
                  : 'Deleting...'
                : isBn
                  ? 'ডিলিট করুন'
                  : 'Delete Tenant'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
