import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import {
  cn,
  formatBillingMonth,
  formatDate,
  formatEntityId,
  formatHumanLabel,
  formatMoney,
} from '@/lib/utils';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  Clock,
  CreditCard,
  DoorOpen,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  Loader2,
  Megaphone,
  MessageSquareWarning,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  User,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';

const CACHE_TTL_MS = 60 * 1000;
const OPS_ONLY_PERMS = ['maintenance.manage', 'complaint.manage', 'notice.manage'];

function extractList(settled) {
  if (!settled || settled.status !== 'fulfilled') return [];
  const raw = settled.value?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

/**
 * Reusable role-aware Command Palette (Ctrl+K / Cmd+K) for:
 * - Owner, Property Manager, Maintenance Staff (mode="workspace")
 * - Platform Super Admin (mode="super_admin")
 */
export function WorkspaceSearchModal({
  open,
  onOpenChange,
  mode = 'workspace',
  superAdminData = null,
}) {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();

  const inputRef = useRef(null);
  const itemRefs = useRef(new Map());
  const lastFetchedRef = useRef(0);
  const lastUserIdRef = useRef(null);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cache, setCache] = useState({
    buildings: [],
    units: [],
    tenants: [],
    agreements: [],
    invoices: [],
    payments: [],
    maintenance: [],
    mechanics: [],
    complaints: [],
    notices: [],
    staff: [],
  });

  const isSuperAdminMode = mode === 'super_admin';
  const isOwner = user?.role === 'OWNER';
  const managerPerms = useMemo(
    () => (Array.isArray(user?.permissions) ? user.permissions : []),
    [user?.permissions]
  );
  const isMaintenanceOnly =
    user?.role === 'MANAGER' &&
    managerPerms.length > 0 &&
    managerPerms.every((p) => OPS_ONLY_PERMS.includes(p));

  const canBuild = !isSuperAdminMode && hasPermission('building.manage');
  const canUnit = !isSuperAdminMode && hasPermission('unit.manage');
  const canTenant = !isSuperAdminMode && hasPermission('tenant.manage');
  const canAgreement = !isSuperAdminMode && hasPermission('agreement.manage');
  const canMeter = !isSuperAdminMode && hasPermission('meter.enter');
  const canInvoice = !isSuperAdminMode && hasPermission('invoice.manage');
  const canPayment = !isSuperAdminMode && hasPermission('payment.collect');
  const canExpense = !isSuperAdminMode && hasPermission('expense.manage');
  const canMaint = !isSuperAdminMode && hasPermission('maintenance.manage');
  const canComplaint = !isSuperAdminMode && hasPermission('complaint.manage');
  const canNotice = !isSuperAdminMode && hasPermission('notice.manage');
  const canReport = !isSuperAdminMode && hasPermission('report.view');
  const canStaff = !isSuperAdminMode && isOwner;

  const placeholder = isSuperAdminMode
    ? 'Search workspaces, owners, join codes, renewals, actions…'
    : isMaintenanceOnly
      ? 'Search work orders (MNT-), complaints, notices, pages…'
      : 'Search buildings, tenants, INV-, REC-, MNT-, pages…';

  const loadWorkspaceIndex = useCallback(
    async (force = false) => {
      if (isSuperAdminMode || !user) return;
      const now = Date.now();
      const cacheFresh =
        !force &&
        lastUserIdRef.current === user.id &&
        lastFetchedRef.current > 0 &&
        now - lastFetchedRef.current < CACHE_TTL_MS;
      if (cacheFresh) return;

      const jobs = [];
      const addJob = (key, reqFn) => {
        jobs.push({ key, promise: reqFn() });
      };

      if (canBuild) addJob('buildings', () => api.get('/buildings'));
      if (canUnit) addJob('units', () => api.get('/units'));
      if (canTenant) addJob('tenants', () => api.get('/tenants'));
      if (canAgreement) addJob('agreements', () => api.get('/agreements'));
      if (canInvoice) addJob('invoices', () => api.get('/invoices'));
      if (canPayment) addJob('payments', () => api.get('/payments'));
      if (canMaint) {
        addJob('maintenance', () => api.get('/maintenance'));
        addJob('mechanics', () => api.get('/mechanics'));
      }
      if (canComplaint) addJob('complaints', () => api.get('/complaints'));
      if (canNotice) addJob('notices', () => api.get('/notices'));
      if (canStaff) addJob('staff', () => api.get('/staff'));

      if (jobs.length === 0) return;

      try {
        setLoading(true);
        const settled = await Promise.allSettled(jobs.map((j) => j.promise));
        const next = {
          buildings: [],
          units: [],
          tenants: [],
          agreements: [],
          invoices: [],
          payments: [],
          maintenance: [],
          mechanics: [],
          complaints: [],
          notices: [],
          staff: [],
        };
        jobs.forEach((job, idx) => {
          next[job.key] = extractList(settled[idx]);
        });
        setCache(next);
        lastFetchedRef.current = Date.now();
        lastUserIdRef.current = user.id;
      } finally {
        setLoading(false);
      }
    },
    [
      isSuperAdminMode,
      user,
      canBuild,
      canUnit,
      canTenant,
      canAgreement,
      canInvoice,
      canPayment,
      canMaint,
      canComplaint,
      canNotice,
      canStaff,
    ]
  );

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
      if (!isSuperAdminMode) {
        loadWorkspaceIndex(false);
      }
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open, isSuperAdminMode, loadWorkspaceIndex]);

  const closeAndRun = useCallback(
    (fn) => {
      onOpenChange(false);
      fn();
    },
    [onOpenChange]
  );

  const pagesAndActions = useMemo(() => {
    if (isSuperAdminMode) {
      return [
        {
          id: 'sa-clients',
          group: 'Super Admin Views & Actions',
          title: 'Client Owners & Workspaces',
          subtitle: 'Manage licenses, unit caps, join codes & expiry dates',
          icon: Building2,
          iconClass: 'text-[#147A6E]',
          keywords: 'clients owners workspaces licenses join code tab',
          onSelect: () => closeAndRun(() => superAdminData?.onSwitchTab?.('clients')),
        },
        {
          id: 'sa-renewals',
          group: 'Super Admin Views & Actions',
          title: 'Maintenance Renewals',
          subtitle: 'Review pending bKash / Nagad renewal TrxIDs',
          icon: Wallet,
          iconClass: 'text-[#059669]',
          keywords: 'renewals payments trxid pending approve reject bkash nagad tab',
          onSelect: () => closeAndRun(() => superAdminData?.onSwitchTab?.('renewals')),
        },
        {
          id: 'sa-onboard',
          group: 'Super Admin Views & Actions',
          title: 'Onboard New Client',
          subtitle: 'Provision a new property owner workspace & Join Code',
          icon: Plus,
          iconClass: 'text-[#0284C7]',
          keywords: 'new client onboard add owner create workspace',
          onSelect: () => closeAndRun(() => superAdminData?.onOpenOnboard?.()),
        },
        {
          id: 'sa-refresh',
          group: 'Super Admin Views & Actions',
          title: 'Refresh Platform Data',
          subtitle: 'Reload overview metrics, owners & renewals',
          icon: RefreshCw,
          iconClass: 'text-[#7C3AED]',
          keywords: 'refresh reload sync platform overview',
          onSelect: () => closeAndRun(() => superAdminData?.onRefresh?.()),
        },
      ];
    }

    const items = [];
    const hideDashboard = isMaintenanceOnly && !canReport;

    if (!hideDashboard) {
      items.push({
        id: 'pg-dashboard',
        title: 'Dashboard',
        subtitle: 'Portfolio occupancy, collections & action alerts',
        icon: LayoutDashboard,
        iconClass: 'text-[#147A6E]',
        keywords: 'dashboard home overview kpi',
        onSelect: () => closeAndRun(() => navigate('/dashboard')),
      });
    }
    if (canBuild) {
      items.push({
        id: 'pg-buildings',
        title: 'Buildings',
        subtitle: 'Portfolio properties, floors & rent roll',
        icon: Building2,
        iconClass: 'text-[#147A6E]',
        keywords: 'buildings properties floors bld add new',
        onSelect: () => closeAndRun(() => navigate('/buildings')),
      });
    }
    if (canUnit) {
      items.push({
        id: 'pg-units',
        title: 'Units & Occupancy',
        subtitle: 'Vacant & occupied flats across buildings',
        icon: DoorOpen,
        iconClass: 'text-[#147A6E]',
        keywords: 'units flats rooms vacant occupied unt',
        onSelect: () => closeAndRun(() => navigate('/units')),
      });
    }
    if (canTenant) {
      items.push(
        {
          id: 'pg-tenants',
          title: 'Tenants & KYC',
          subtitle: 'Current residents, NID verification & portal status',
          icon: Users,
          iconClass: 'text-[#0284C7]',
          keywords: 'tenants residents kyc nid ten',
          onSelect: () => closeAndRun(() => navigate('/tenants')),
        },
        {
          id: 'pg-new-tenant',
          title: 'New Tenant',
          subtitle: 'Register a new resident profile',
          icon: UserPlus,
          iconClass: 'text-[#0284C7]',
          keywords: 'add new tenant register resident',
          onSelect: () => closeAndRun(() => navigate('/tenants/new')),
        }
      );
    }
    if (canAgreement) {
      items.push(
        {
          id: 'pg-agreements',
          title: 'Lease Agreements',
          subtitle: 'Active & terminated contracts, PDFs & move-out',
          icon: FileText,
          iconClass: 'text-[#0284C7]',
          keywords: 'agreements lease contract agr pdf settlement',
          onSelect: () => closeAndRun(() => navigate('/agreements')),
        },
        {
          id: 'pg-movein',
          title: 'Move-In Wizard',
          subtitle: 'Atomic lease activation, unit assignment & deposits',
          icon: UserPlus,
          iconClass: 'text-[#147A6E]',
          keywords: 'move in wizard lease new deposit',
          onSelect: () => closeAndRun(() => navigate('/move-in')),
        }
      );
    }
    if (canMeter) {
      items.push({
        id: 'pg-meters',
        title: 'Meter Readings',
        subtitle: 'Enter electricity, water & gas sub-meter units',
        icon: Gauge,
        iconClass: 'text-[#D97706]',
        keywords: 'meter reading mtr electricity gas water utility',
        onSelect: () => closeAndRun(() => navigate('/billing/meter-readings')),
      });
    }
    if (canInvoice) {
      items.push(
        {
          id: 'pg-invoices',
          title: 'Invoices & Monthly Billing',
          subtitle: 'Run monthly rent billing & inspect invoices',
          icon: Receipt,
          iconClass: 'text-[#059669]',
          keywords: 'invoices billing run monthly rent inv',
          onSelect: () => closeAndRun(() => navigate('/billing/invoices')),
        },
        {
          id: 'pg-dues',
          title: 'Dues & Aging',
          subtitle: 'Overdue balances & resident follow-ups',
          icon: Clock,
          iconClass: 'text-[#E11D48]',
          keywords: 'dues overdue aging unpaid late fee',
          onSelect: () => closeAndRun(() => navigate('/billing/dues')),
        }
      );
    }
    if (canPayment) {
      items.push({
        id: 'pg-payments',
        title: 'Collect Payment & Receipts',
        subtitle: 'Record FIFO payments & download REC- PDFs',
        icon: CreditCard,
        iconClass: 'text-[#059669]',
        keywords: 'collect payment receipt rec fifo bkash nagad cash bank void',
        onSelect: () => closeAndRun(() => navigate('/billing/payments')),
      });
    }
    if (isOwner) {
      items.push({
        id: 'pg-billtypes',
        title: 'Bill Types & Rates',
        subtitle: 'Configure utility tariffs & recurring charges',
        icon: SlidersHorizontal,
        iconClass: 'text-[#059669]',
        keywords: 'bill types utility rates tariffs electricity gas water',
        onSelect: () => closeAndRun(() => navigate('/billing/bill-types')),
      });
    }
    if (canMaint) {
      items.push(
        {
          id: 'pg-maintenance',
          title: 'Maintenance & Work Orders',
          subtitle: 'Manage repair tickets, photos & auto-linked costs',
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          keywords: 'maintenance work order repair ticket mnt new',
          onSelect: () => closeAndRun(() => navigate('/operations/maintenance')),
        },
        {
          id: 'pg-mechanics',
          title: 'Mechanics Directory',
          subtitle: 'Plumbers, electricians & technicians',
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          keywords: 'mechanics technicians plumber electrician mec',
          onSelect: () => closeAndRun(() => navigate('/operations/mechanics')),
        }
      );
    }
    if (canComplaint) {
      items.push({
        id: 'pg-complaints',
        title: 'Resident Complaints',
        subtitle: 'Review tenant grievances & post replies',
        icon: MessageSquareWarning,
        iconClass: 'text-[#E11D48]',
        keywords: 'complaints grievance reply cmp',
        onSelect: () => closeAndRun(() => navigate('/operations/complaints')),
      });
    }
    if (canNotice) {
      items.push({
        id: 'pg-notices',
        title: 'Notices & Announcements',
        subtitle: 'Publish building-wide bulletins & pinned notices',
        icon: Megaphone,
        iconClass: 'text-[#D97706]',
        keywords: 'notices announcements bulletins ntc',
        onSelect: () => closeAndRun(() => navigate('/operations/notices')),
      });
    }
    if (canExpense) {
      items.push({
        id: 'pg-expenses',
        title: 'Property Expenses',
        subtitle: 'Operating costs & maintenance spend',
        icon: Wallet,
        iconClass: 'text-[#059669]',
        keywords: 'expenses cost spending exp',
        onSelect: () => closeAndRun(() => navigate('/expenses')),
      });
    }
    if (canReport) {
      items.push({
        id: 'pg-reports',
        title: 'Reports',
        subtitle: 'Financial, occupancy & audit reports',
        icon: BarChart3,
        iconClass: 'text-[#7C3AED]',
        keywords: 'reports analytics csv print export',
        onSelect: () => closeAndRun(() => navigate('/reports')),
      });
    }
    if (isOwner) {
      items.push(
        {
          id: 'pg-staff',
          title: 'Staff & Roles',
          subtitle: 'Manage managers, field staff & RBAC permissions',
          icon: ShieldCheck,
          iconClass: 'text-[#0284C7]',
          keywords: 'staff roles permissions manager rbac stf',
          onSelect: () => closeAndRun(() => navigate('/staff')),
        },
        {
          id: 'pg-activity',
          title: 'Activity Log',
          subtitle: 'Timestamped audit trail across your workspace',
          icon: History,
          iconClass: 'text-[#7C3AED]',
          keywords: 'activity log audit history',
          onSelect: () => closeAndRun(() => navigate('/activity-log')),
        },
        {
          id: 'pg-license',
          title: 'License & Settings',
          subtitle: 'Workspace Join Code, QR, plan & renewals',
          icon: BadgeCheck,
          iconClass: 'text-[#7C3AED]',
          keywords: 'license settings join code qr plan renewal',
          onSelect: () => closeAndRun(() => navigate('/settings/license')),
        }
      );
    }

    items.push({
      id: 'pg-profile',
      title: 'My Profile',
      subtitle: 'Photo, contact details, password & access scope',
      icon: User,
      iconClass: 'text-[#0284C7]',
      keywords: 'profile account password photo',
      onSelect: () => closeAndRun(() => navigate('/profile')),
    });

    return items;
  }, [
    isSuperAdminMode,
    superAdminData,
    isOwner,
    isMaintenanceOnly,
    canBuild,
    canUnit,
    canTenant,
    canAgreement,
    canMeter,
    canInvoice,
    canPayment,
    canMaint,
    canComplaint,
    canNotice,
    canExpense,
    canReport,
    closeAndRun,
    navigate,
  ]);

  const trimmedQuery = query.trim().toLowerCase();

  const sections = useMemo(() => {
    const groups = [];

    if (isSuperAdminMode) {
      const owners = Array.isArray(superAdminData?.owners) ? superAdminData.owners : [];
      const renewals = Array.isArray(superAdminData?.payments) ? superAdminData.payments : [];

      if (!trimmedQuery) {
        groups.push({ label: 'Super Admin Views & Actions', items: pagesAndActions });
        if (owners.length > 0) {
          groups.push({
            label: 'Client Workspaces & Licenses',
            items: owners.slice(0, 5).map((o) => ({
              id: `sa-own-${o.id}`,
              title: o.workspace_name || o.name,
              code: formatEntityId('license', o.license_id || o.id),
              subtitle: `${o.name} · ${o.email}${o.join_code ? ` · ${o.join_code}` : ''}`,
              status: o.effective_status || o.license_status,
              icon: Building2,
              iconClass: 'text-[#147A6E]',
              onSelect: () => closeAndRun(() => superAdminData?.onSelectOwner?.(o)),
            })),
          });
        }
        return groups;
      }

      const matchedOwners = owners
        .filter((o) =>
          `${formatEntityId('license', o.license_id || o.id)} ${o.workspace_name || ''} ${o.name || ''} ${o.email || ''} ${o.join_code || ''} ${o.phone || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 6)
        .map((o) => ({
          id: `sa-own-${o.id}`,
          title: o.workspace_name || o.name,
          code: formatEntityId('license', o.license_id || o.id),
          subtitle: `${o.name} · ${o.email}${o.join_code ? ` · ${o.join_code}` : ''}`,
          status: o.effective_status || o.license_status,
          icon: Building2,
          iconClass: 'text-[#147A6E]',
          onSelect: () => closeAndRun(() => superAdminData?.onSelectOwner?.(o)),
        }));
      if (matchedOwners.length > 0) {
        groups.push({ label: 'Client Workspaces & Licenses', items: matchedOwners });
      }

      const matchedRenewals = renewals
        .filter((p) =>
          `${formatEntityId('renewal', p.id)} ${p.trx_id || ''} ${p.workspace_name || ''} ${p.owner_name || ''} ${p.owner_email || ''} ${p.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 6)
        .map((p) => ({
          id: `sa-rnw-${p.id}`,
          title: p.trx_id || formatEntityId('renewal', p.id),
          code: formatEntityId('renewal', p.id),
          subtitle: `${p.workspace_name || p.owner_name || 'Workspace'} · ${formatMoney(p.amount)}`,
          status: p.status,
          icon: Wallet,
          iconClass: 'text-[#059669]',
          onSelect: () => closeAndRun(() => superAdminData?.onSelectRenewal?.(p)),
        }));
      if (matchedRenewals.length > 0) {
        groups.push({ label: 'Maintenance Renewals', items: matchedRenewals });
      }

      const matchedActions = pagesAndActions.filter((a) =>
        `${a.title} ${a.subtitle} ${a.keywords}`.toLowerCase().includes(trimmedQuery)
      );
      if (matchedActions.length > 0) {
        groups.push({ label: 'Super Admin Views & Actions', items: matchedActions });
      }

      return groups;
    }

    // Workspace mode (Owner / Manager / Maintenance Staff)
    if (!trimmedQuery) {
      groups.push({ label: 'Pages & Quick Actions', items: pagesAndActions.slice(0, 8) });
      return groups;
    }

    const matchedPages = pagesAndActions.filter((p) =>
      `${p.title} ${p.subtitle} ${p.keywords}`.toLowerCase().includes(trimmedQuery)
    );
    if (matchedPages.length > 0) {
      groups.push({ label: 'Pages & Quick Actions', items: matchedPages.slice(0, 6) });
    }

    if (canBuild) {
      const matchedBuildings = cache.buildings
        .filter((b) =>
          `${formatEntityId('building', b.id)} ${b.name || ''} ${b.address || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((b) => ({
          id: `bld-${b.id}`,
          title: b.name || 'Building',
          code: formatEntityId('building', b.id),
          subtitle: b.address || `${b.total_floors || 0} floors`,
          icon: Building2,
          iconClass: 'text-[#147A6E]',
          onSelect: () => closeAndRun(() => navigate(`/buildings/${b.id}`)),
        }));
      if (matchedBuildings.length > 0) {
        groups.push({ label: 'Buildings', items: matchedBuildings });
      }
    }

    if (canUnit) {
      const matchedUnits = cache.units
        .filter((u) =>
          `${formatEntityId('unit', u.id)} ${u.unit_no || ''} ${u.building_name || ''} ${u.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((u) => ({
          id: `unt-${u.id}`,
          title: `Flat ${u.unit_no}`,
          code: formatEntityId('unit', u.id),
          subtitle: `${u.building_name || 'Building'} · ${formatMoney(u.base_rent || 0)}`,
          status: u.status,
          icon: DoorOpen,
          iconClass: 'text-[#147A6E]',
          onSelect: () => closeAndRun(() => navigate('/units')),
        }));
      if (matchedUnits.length > 0) {
        groups.push({ label: 'Units', items: matchedUnits });
      }
    }

    if (canTenant) {
      const matchedTenants = cache.tenants
        .filter((t) =>
          `${formatEntityId('tenant', t.id)} ${t.full_name || ''} ${t.phone || ''} ${t.email || ''} ${t.nid_number || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((t) => ({
          id: `ten-${t.id}`,
          title: t.full_name || 'Tenant',
          code: formatEntityId('tenant', t.id),
          subtitle: `${t.phone || ''}${t.unit_no ? ` · Flat ${t.unit_no}` : ''}`,
          status: t.status,
          icon: Users,
          iconClass: 'text-[#0284C7]',
          onSelect: () => closeAndRun(() => navigate(`/tenants/${t.id}`)),
        }));
      if (matchedTenants.length > 0) {
        groups.push({ label: 'Tenants', items: matchedTenants });
      }
    }

    if (canAgreement) {
      const matchedAgreements = cache.agreements
        .filter((a) =>
          `${formatEntityId('agreement', a.id)} ${a.tenant_name || ''} ${a.unit_no || ''} ${a.building_name || ''} ${a.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((a) => ({
          id: `agr-${a.id}`,
          title: `${a.tenant_name || 'Resident'} · Flat ${a.unit_no || ''}`,
          code: formatEntityId('agreement', a.id),
          subtitle: `${a.building_name || ''} · ${formatMoney(a.monthly_rent || 0)}/mo`,
          status: a.status,
          icon: FileText,
          iconClass: 'text-[#0284C7]',
          onSelect: () => closeAndRun(() => navigate(`/agreements/${a.id}`)),
        }));
      if (matchedAgreements.length > 0) {
        groups.push({ label: 'Agreements', items: matchedAgreements });
      }
    }

    if (canInvoice) {
      const matchedInvoices = cache.invoices
        .filter((i) =>
          `${i.invoice_no || ''} ${formatEntityId('invoice', i.id)} ${i.tenant_name || ''} ${i.unit_no || ''} ${formatBillingMonth(i.billing_month)} ${i.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((i) => ({
          id: `inv-${i.id}`,
          title: i.tenant_name ? `${i.tenant_name} · ${formatBillingMonth(i.billing_month)}` : formatBillingMonth(i.billing_month),
          code: i.invoice_no || formatEntityId('invoice', i.id),
          subtitle: `${i.unit_no ? `Flat ${i.unit_no} · ` : ''}${formatMoney(i.total || 0)}`,
          status: i.status,
          icon: Receipt,
          iconClass: 'text-[#059669]',
          onSelect: () => closeAndRun(() => navigate(`/billing/invoices/${i.id}`)),
        }));
      if (matchedInvoices.length > 0) {
        groups.push({ label: 'Invoices', items: matchedInvoices });
      }
    }

    if (canPayment) {
      const matchedPayments = cache.payments
        .filter((p) =>
          `${p.receipt_no || ''} ${p.tenant_name || ''} ${p.invoice_no || ''} ${p.method || ''} ${p.amount || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((p) => ({
          id: `rec-${p.id}`,
          title: p.tenant_name || 'Payment Receipt',
          code: p.receipt_no || `REC-${p.id}`,
          subtitle: `${formatDate(p.paid_on)} · ${formatMoney(p.amount || 0)}`,
          status: p.is_void ? 'VOID' : 'PAID',
          icon: CreditCard,
          iconClass: 'text-[#059669]',
          onSelect: () => closeAndRun(() => navigate('/billing/payments')),
        }));
      if (matchedPayments.length > 0) {
        groups.push({ label: 'Receipts & Payments', items: matchedPayments });
      }
    }

    if (canMaint) {
      const matchedMaint = cache.maintenance
        .filter((m) =>
          `${formatEntityId('maintenance', m.id)} ${m.title || ''} ${m.category || ''} ${m.unit_no || ''} ${m.building_name || ''} ${m.mechanic_name || ''} ${m.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 5)
        .map((m) => ({
          id: `mnt-${m.id}`,
          title: m.title || 'Maintenance Ticket',
          code: formatEntityId('maintenance', m.id),
          subtitle: `${m.unit_no ? `Flat ${m.unit_no} · ` : ''}${m.category || ''}${m.mechanic_name ? ` · ${m.mechanic_name}` : ''}`,
          status: m.status,
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          onSelect: () => closeAndRun(() => navigate('/operations/maintenance')),
        }));
      if (matchedMaint.length > 0) {
        groups.push({ label: 'Maintenance Work Orders', items: matchedMaint });
      }

      const matchedMechanics = cache.mechanics
        .filter((m) =>
          `${formatEntityId('mechanic', m.id)} ${m.name || ''} ${m.specialty || ''} ${m.phone || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 4)
        .map((m) => ({
          id: `mec-${m.id}`,
          title: m.name || 'Technician',
          code: formatEntityId('mechanic', m.id),
          subtitle: `${m.specialty || 'General'}${m.phone ? ` · ${m.phone}` : ''}`,
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          onSelect: () => closeAndRun(() => navigate('/operations/mechanics')),
        }));
      if (matchedMechanics.length > 0) {
        groups.push({ label: 'Mechanics Directory', items: matchedMechanics });
      }
    }

    if (canComplaint) {
      const matchedComplaints = cache.complaints
        .filter((c) =>
          `${formatEntityId('complaint', c.id)} ${c.subject || ''} ${c.tenant_name || ''} ${c.status || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 4)
        .map((c) => ({
          id: `cmp-${c.id}`,
          title: c.subject || 'Complaint',
          code: formatEntityId('complaint', c.id),
          subtitle: `${c.tenant_name || 'Resident'} · ${formatDate(c.created_at)}`,
          status: c.status,
          icon: MessageSquareWarning,
          iconClass: 'text-[#E11D48]',
          onSelect: () => closeAndRun(() => navigate('/operations/complaints')),
        }));
      if (matchedComplaints.length > 0) {
        groups.push({ label: 'Complaints', items: matchedComplaints });
      }
    }

    if (canNotice) {
      const matchedNotices = cache.notices
        .filter((n) =>
          `${formatEntityId('notice', n.id)} ${n.title || ''} ${n.body || ''} ${n.building_name || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 4)
        .map((n) => ({
          id: `ntc-${n.id}`,
          title: n.title || 'Notice',
          code: formatEntityId('notice', n.id),
          subtitle: `${n.building_name || 'All Buildings'} · ${formatDate(n.publish_on)}`,
          icon: Megaphone,
          iconClass: 'text-[#D97706]',
          onSelect: () => closeAndRun(() => navigate('/operations/notices')),
        }));
      if (matchedNotices.length > 0) {
        groups.push({ label: 'Notices', items: matchedNotices });
      }
    }

    if (canStaff) {
      const matchedStaff = cache.staff
        .filter((s) =>
          `${formatEntityId('staff', s.id)} ${s.name || ''} ${s.email || ''} ${s.phone || ''}`
            .toLowerCase()
            .includes(trimmedQuery)
        )
        .slice(0, 4)
        .map((s) => ({
          id: `stf-${s.id}`,
          title: s.name || 'Staff Member',
          code: formatEntityId('staff', s.id),
          subtitle: `${s.email || ''}${s.role ? ` · ${formatHumanLabel(s.role)}` : ''}`,
          status: s.is_active === false ? 'INACTIVE' : 'ACTIVE',
          icon: ShieldCheck,
          iconClass: 'text-[#0284C7]',
          onSelect: () => closeAndRun(() => navigate('/staff')),
        }));
      if (matchedStaff.length > 0) {
        groups.push({ label: 'Staff & Roles', items: matchedStaff });
      }
    }

    return groups;
  }, [
    isSuperAdminMode,
    superAdminData,
    trimmedQuery,
    pagesAndActions,
    cache,
    canBuild,
    canUnit,
    canTenant,
    canAgreement,
    canInvoice,
    canPayment,
    canMaint,
    canComplaint,
    canNotice,
    canStaff,
    closeAndRun,
    navigate,
  ]);

  const flatItems = useMemo(
    () => sections.flatMap((section) => section.items),
    [sections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmedQuery]);

  useEffect(() => {
    if (flatItems.length === 0) return;
    if (activeIndex >= flatItems.length) {
      setActiveIndex(0);
      return;
    }
    const el = itemRefs.current.get(activeIndex);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, flatItems.length]);

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      const target = flatItems[activeIndex];
      if (target) {
        e.preventDefault();
        target.onSelect();
      }
    }
  };

  let runningIdx = 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden rounded-2xl border-[#E2E8F0] bg-white">
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2E8F0] pr-12">
          <Search className="h-4.5 w-4.5 text-[#147A6E] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={placeholder}
            aria-label="Global workspace search"
            className="flex-1 bg-transparent text-[14px] text-[#0F172A] placeholder:text-slate-500 outline-none min-w-0"
          />
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#147A6E] shrink-0" />
          ) : (
            <div className="flex items-center gap-1 shrink-0">
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="h-6 w-6 rounded hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {!isSuperAdminMode && (
                <button
                  type="button"
                  onClick={() => loadWorkspaceIndex(true)}
                  title="Refresh search index"
                  aria-label="Refresh search index"
                  className="h-6 w-6 rounded hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Grouped Results */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-[#EEF2F6]">
          {flatItems.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13px] text-[#475569]">
              No matches found for{' '}
              <strong className="text-[#0F172A]">&ldquo;{query.trim()}&rdquo;</strong>.
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.label} className="p-2.5 space-y-1">
                <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                  {section.label}
                </div>
                {section.items.map((item) => {
                  const idx = runningIdx;
                  runningIdx += 1;
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        if (el) itemRefs.current.set(idx, el);
                        else itemRefs.current.delete(idx);
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={cn(
                        'w-full text-left flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl transition-colors',
                        isActive ? 'bg-teal-50/90 ring-1 ring-[#147A6E]/25' : 'hover:bg-[#F8FAFC]'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={cn('h-4 w-4 shrink-0', item.iconClass)} />
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#0F172A] flex items-center gap-2 truncate">
                            {item.code && (
                              <span className="font-mono text-[11.5px] font-bold text-[#0F766E] shrink-0">
                                {item.code}
                              </span>
                            )}
                            <span className="truncate">{item.title}</span>
                          </div>
                          {item.subtitle && (
                            <div className="text-[11.5px] text-[#475569] truncate">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.status && <StatusBadge status={item.status} />}
                        <ArrowRight
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-[#147A6E]' : 'text-[#475569]'
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Keyboard Footer Hints */}
        <div className="px-4 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#475569]">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          {loading ? (
            <span className="text-[#147A6E] font-semibold">Updating records…</span>
          ) : (
            <span>
              {isSuperAdminMode
                ? 'Platform search'
                : isMaintenanceOnly
                  ? 'Scoped to operations'
                  : 'Scoped to your permissions'}
            </span>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default WorkspaceSearchModal;
