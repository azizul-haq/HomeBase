import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  cn,
  formatBillingMonth,
  formatDate,
  formatEntityId,
  formatHumanLabel,
  formatMoney,
  formatPaymentMethod,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  DoorOpen,
  Download,
  FileText,
  Gauge,
  History,
  Home,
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
  UserCog,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';

const CACHE_TTL_MS = 60 * 1000;
const BATCH_SIZE = 3;
const OPS_ONLY_PERMS = ['maintenance.manage', 'complaint.manage', 'notice.manage'];

function extractList(settled) {
  if (!settled || settled.status !== 'fulfilled') return [];
  const raw = settled.value?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

function stripAlphaNum(val) {
  return String(val || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function matchesQuery(rawQuery, fields) {
  const tokens = String(rawQuery || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = fields
    .filter((f) => f !== null && f !== undefined && f !== '')
    .map((f) => String(f).toLowerCase())
    .join(' ');
  const compact = haystack.replace(/[^a-z0-9]/g, '');

  return tokens.every((tok) => {
    const compactTok = tok.replace(/[^a-z0-9]/g, '');
    return haystack.includes(tok) || (compactTok.length > 0 && compact.includes(compactTok));
  });
}

function getReceiptMethodLabel(payment) {
  if (!payment) return '—';
  const note = String(payment.note || '').toLowerCase();
  if (
    note.includes('debit / credit card') ||
    String(payment.reference_no || '').startsWith('CARD-')
  ) {
    return 'Card';
  }
  return formatPaymentMethod(payment.method);
}

/**
 * Real inline Topbar Search Input + Anchored Dropdown Panel.
 * Zero popup modal, zero dark backdrop, zero "Ctrl K" badge.
 * Modes: "workspace" (Owner/Manager/Maintenance Staff), "tenant", "super_admin".
 */
export function TopbarSearch({
  mode = 'workspace',
  theme = 'light',
  tenantData = null,
  superAdminData = null,
}) {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();

  const containerRef = useRef(null);
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const itemRefs = useRef(new Map());
  const lastFetchedRef = useRef(0);
  const lastUserKeyRef = useRef('');
  const loadingRef = useRef(false);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchErrors, setFetchErrors] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [downloadingKey, setDownloadingKey] = useState(null);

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

  const isSuperAdmin = mode === 'super_admin';
  const isTenant = mode === 'tenant';
  const isWorkspace = mode === 'workspace';
  const isDark = theme === 'dark';

  const isOwner = user?.role === 'OWNER';
  const managerPerms = useMemo(
    () => (Array.isArray(user?.permissions) ? user.permissions : []),
    [user?.permissions]
  );
  const isMaintenanceOnly =
    user?.role === 'MANAGER' &&
    managerPerms.length > 0 &&
    managerPerms.every((p) => OPS_ONLY_PERMS.includes(p));

  const canBuild = isWorkspace && hasPermission('building.manage');
  const canUnit = isWorkspace && hasPermission('unit.manage');
  const canTenant = isWorkspace && hasPermission('tenant.manage');
  const canAgreement = isWorkspace && hasPermission('agreement.manage');
  const canMeter = isWorkspace && hasPermission('meter.enter');
  const canInvoice = isWorkspace && hasPermission('invoice.manage');
  const canPayment = isWorkspace && hasPermission('payment.collect');
  const canExpense = isWorkspace && hasPermission('expense.manage');
  const canMaint = isWorkspace && hasPermission('maintenance.manage');
  const canComplaint = isWorkspace && hasPermission('complaint.manage');
  const canNotice = isWorkspace && hasPermission('notice.manage');
  const canReport = isWorkspace && hasPermission('report.view');
  const canStaff = isWorkspace && isOwner;

  const { isBn } = useWorkspaceLang();
  const placeholder = isSuperAdmin
    ? 'Search by ID, name, email, or code...'
    : isTenant
      ? isBn
        ? 'বিল, রশিদ, মেরামত বা নোটিশ খুঁজুন...'
        : 'Search INV, REC, MNT, Notices...'
      : isMaintenanceOnly
        ? isBn
          ? 'মেরামত, অভিযোগ বা নোটিশ খুঁজুন...'
          : 'Search MNT, Complaints, Notices...'
        : isBn
          ? 'ভবন, ভাড়াটিয়া, বিল বা রশিদ খুঁজুন...'
          : 'Search Buildings, Tenants, INV, REC...';

  const loadIndex = useCallback(
    async (force = false) => {
      if (isSuperAdmin || !user || loadingRef.current) return;

      const userKey = `${mode}:${user.id || ''}`;
      const now = Date.now();
      const cacheFresh =
        !force &&
        lastUserKeyRef.current === userKey &&
        lastFetchedRef.current > 0 &&
        now - lastFetchedRef.current < CACHE_TTL_MS;
      if (cacheFresh) return;

      const jobs = [];
      const addJob = (key, fn) => jobs.push({ key, fn });

      if (isTenant) {
        addJob('invoices', () => api.get('/portal/invoices'));
        addJob('payments', () => api.get('/portal/payments'));
        addJob('maintenance', () => api.get('/portal/maintenance'));
      } else {
        if (canBuild) addJob('buildings', () => api.get('/buildings'));
        if (canUnit) addJob('units', () => api.get('/units?limit=100'));
        if (canTenant) addJob('tenants', () => api.get('/tenants?limit=100'));
        if (canAgreement) addJob('agreements', () => api.get('/agreements?limit=100'));
        if (canInvoice) addJob('invoices', () => api.get('/invoices?limit=100'));
        if (canPayment) addJob('payments', () => api.get('/payments?limit=100'));
        if (canMaint) {
          addJob('maintenance', () => api.get('/maintenance?limit=100'));
          addJob('mechanics', () => api.get('/mechanics'));
        }
        if (canComplaint) addJob('complaints', () => api.get('/complaints?limit=100'));
        if (canNotice) addJob('notices', () => api.get('/notices?limit=100'));
        if (canStaff) addJob('staff', () => api.get('/staff'));
      }

      if (jobs.length === 0) return;

      loadingRef.current = true;
      setLoading(true);
      setFetchErrors(0);

      try {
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
        let succeeded = 0;
        let failed = 0;

        // Sequential micro-batches of 3 to respect Supavisor max: 3 pool
        for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
          const slice = jobs.slice(i, i + BATCH_SIZE);
          const settled = await Promise.allSettled(slice.map((j) => j.fn()));
          slice.forEach((job, idx) => {
            const res = settled[idx];
            if (res.status === 'fulfilled') {
              succeeded += 1;
              const list = extractList(res);
              next[job.key] =
                isTenant && job.key === 'payments' ? list.filter((p) => !p.is_void) : list;
            } else {
              failed += 1;
            }
          });
        }

        setCache((prev) => ({ ...prev, ...next }));
        setFetchErrors(failed);
        if (succeeded > 0 && failed === 0) {
          lastFetchedRef.current = Date.now();
          lastUserKeyRef.current = userKey;
        }
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [
      isSuperAdmin,
      isTenant,
      mode,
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

  // Close dropdown on click outside
  useEffect(() => {
    const handleMouseDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setMobileExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  const closeDropdown = useCallback((clearText = false) => {
    setOpen(false);
    setMobileExpanded(false);
    setActiveIndex(0);
    if (clearText) setQuery('');
  }, []);

  const runAction = useCallback(
    (fn) => {
      closeDropdown(true);
      fn();
    },
    [closeDropdown]
  );

  const downloadPdf = useCallback(async (urlPath, filename, key, successMsg) => {
    let objUrl = null;
    try {
      setDownloadingKey(key);
      const blob = await api.get(urlPath, { responseType: 'blob' });
      objUrl = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = objUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.message || 'Could not download PDF');
    } finally {
      setDownloadingKey(null);
      if (objUrl) setTimeout(() => window.URL.revokeObjectURL(objUrl), 1000);
    }
  }, []);

  const portalSummary = tenantData?.portalSummary || null;
  const tenantLease = portalSummary?.lease || null;
  const tenantDue = Number(portalSummary?.financials?.total_outstanding_dues || 0);
  const earliestUnpaidId = portalSummary?.unpaid_invoices?.[0]?.id || null;

  const quickPages = useMemo(() => {
    if (isSuperAdmin) {
      return [
        {
          id: 'sa-clients',
          title: 'Client Owners & Workspaces',
          subtitle: 'Manage licenses, unit caps & join codes',
          icon: Building2,
          iconClass: 'text-[#0F766E]',
          keywords: 'clients owners workspaces licenses join code',
          onSelect: () => runAction(() => superAdminData?.onSwitchTab?.('clients')),
        },
        {
          id: 'sa-renewals',
          title: 'Maintenance Renewals',
          subtitle: 'Review bKash / Nagad renewal TrxIDs',
          icon: Wallet,
          iconClass: 'text-[#059669]',
          keywords: 'renewals payments trxid pending bkash nagad',
          onSelect: () => runAction(() => superAdminData?.onSwitchTab?.('renewals')),
        },
        {
          id: 'sa-plans',
          title: 'Plans & Pricing',
          subtitle: 'Edit Starter, Growth & Enterprise tiers',
          icon: SlidersHorizontal,
          iconClass: 'text-[#7C3AED]',
          keywords: 'plans pricing starter growth enterprise',
          onSelect: () => runAction(() => superAdminData?.onSwitchTab?.('plans')),
        },
        {
          id: 'sa-leads',
          title: 'Setup Leads (INQ-)',
          subtitle: 'Review Landing Page setup requests',
          icon: Bell,
          iconClass: 'text-[#D97706]',
          keywords: 'leads inquiries setup request inq',
          onSelect: () => runAction(() => superAdminData?.onSwitchTab?.('leads')),
        },
        {
          id: 'sa-onboard',
          title: 'Onboard New Client',
          subtitle: 'Provision a new property owner workspace',
          icon: Plus,
          iconClass: 'text-[#0284C7]',
          keywords: 'onboard new client owner create workspace',
          onSelect: () => runAction(() => superAdminData?.onOpenOnboard?.()),
        },
        {
          id: 'sa-refresh',
          title: 'Refresh Platform Data',
          subtitle: 'Reload overview metrics, owners & renewals',
          icon: RefreshCw,
          iconClass: 'text-[#7C3AED]',
          keywords: 'refresh reload sync',
          onSelect: () => runAction(() => superAdminData?.onRefresh?.()),
        },
      ];
    }

    if (isTenant) {
      const items = [];
      if (tenantDue > 0) {
        items.push({
          id: 'tp-pay',
          title: `Pay Rent (${formatMoney(tenantDue)})`,
          subtitle: 'Open online payment sandbox',
          icon: CreditCard,
          iconClass: 'text-[#059669]',
          keywords: 'pay rent due bkash nagad card bank',
          onSelect: () =>
            runAction(() =>
              navigate(earliestUnpaidId ? `/portal/invoices?pay=${earliestUnpaidId}` : '/portal/invoices')
            ),
        });
      }
      if (tenantLease?.id) {
        const agrCode = formatEntityId('agreement', tenantLease.id);
        items.push({
          id: 'tp-agr',
          title: 'Download Agreement PDF',
          subtitle: `${agrCode} · Official tenancy copy`,
          icon: Download,
          iconClass: 'text-[#0F766E]',
          keywords: 'agreement lease pdf download contract',
          onSelect: () =>
            downloadPdf(
              `/agreements/${tenantLease.id}/pdf`,
              `Agreement-${agrCode}.pdf`,
              'tp-agr',
              'Agreement PDF downloaded'
            ),
        });
      }
      items.push(
        {
          id: 'tp-dash',
          title: 'Dashboard',
          subtitle: 'Rent status, bills & building notices',
          icon: Home,
          iconClass: 'text-[#0F766E]',
          keywords: 'dashboard home overview',
          onSelect: () => runAction(() => navigate('/portal/dashboard')),
        },
        {
          id: 'tp-lease',
          title: 'My Lease & Meters',
          subtitle: 'Deposit ledger, tariffs & MTR- readings',
          icon: FileText,
          iconClass: 'text-[#0284C7]',
          keywords: 'lease deposit meter mtr electricity utility',
          onSelect: () => runAction(() => navigate('/portal/lease')),
        },
        {
          id: 'tp-bills',
          title: 'Bills & Receipts',
          subtitle: 'All INV- invoices & REC- payment receipts',
          icon: Receipt,
          iconClass: 'text-[#059669]',
          keywords: 'bills invoices receipts inv rec payment',
          onSelect: () => runAction(() => navigate('/portal/invoices')),
        },
        {
          id: 'tp-service',
          title: 'Service Desk',
          subtitle: 'Request repair or lodge a complaint',
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          keywords: 'repair maintenance complaint mnt plumber electrician',
          onSelect: () => runAction(() => navigate('/portal/service-desk')),
        },
        {
          id: 'tp-profile',
          title: 'My Profile',
          subtitle: 'Photo, phone, emergency contact & password',
          icon: UserCog,
          iconClass: 'text-[#0284C7]',
          keywords: 'profile photo phone emergency contact password',
          onSelect: () => runAction(() => navigate('/portal/profile')),
        }
      );
      return items;
    }

    const items = [];
    const hideDashboard = isMaintenanceOnly && !canReport;
    if (!hideDashboard) {
      items.push({
        id: 'ws-dash',
        title: 'Dashboard',
        subtitle: 'Occupancy, collections & alerts',
        icon: LayoutDashboard,
        iconClass: 'text-[#0F766E]',
        keywords: 'dashboard home overview',
        onSelect: () => runAction(() => navigate('/dashboard')),
      });
    }
    if (canBuild) {
      items.push({
        id: 'ws-bld',
        title: 'Buildings',
        subtitle: 'Properties, floors & rent roll',
        icon: Building2,
        iconClass: 'text-[#0F766E]',
        keywords: 'buildings properties bld',
        onSelect: () => runAction(() => navigate('/buildings')),
      });
    }
    if (canUnit) {
      items.push({
        id: 'ws-unt',
        title: 'Units & Occupancy',
        subtitle: 'Vacant & occupied flats',
        icon: DoorOpen,
        iconClass: 'text-[#0F766E]',
        keywords: 'units flats unt vacant occupied',
        onSelect: () => runAction(() => navigate('/units')),
      });
    }
    if (canTenant) {
      items.push(
        {
          id: 'ws-ten',
          title: 'Tenants & KYC',
          subtitle: 'Residents & NID verification',
          icon: Users,
          iconClass: 'text-[#0284C7]',
          keywords: 'tenants residents kyc nid ten',
          onSelect: () => runAction(() => navigate('/tenants')),
        },
        {
          id: 'ws-new-ten',
          title: 'New Tenant',
          subtitle: 'Register a new resident profile',
          icon: UserPlus,
          iconClass: 'text-[#0284C7]',
          keywords: 'new add tenant',
          onSelect: () => runAction(() => navigate('/tenants/new')),
        }
      );
    }
    if (canAgreement) {
      items.push(
        {
          id: 'ws-agr',
          title: 'Lease Agreements',
          subtitle: 'Active & archived contracts',
          icon: FileText,
          iconClass: 'text-[#0284C7]',
          keywords: 'agreements lease contract agr',
          onSelect: () => runAction(() => navigate('/agreements')),
        },
        {
          id: 'ws-movein',
          title: 'Move-In Wizard',
          subtitle: 'Create lease & collect deposit',
          icon: UserPlus,
          iconClass: 'text-[#0F766E]',
          keywords: 'move in wizard lease',
          onSelect: () => runAction(() => navigate('/move-in')),
        }
      );
    }
    if (canMeter) {
      items.push({
        id: 'ws-mtr',
        title: 'Meter Readings',
        subtitle: 'Sub-meter utility entries',
        icon: Gauge,
        iconClass: 'text-[#D97706]',
        keywords: 'meter reading mtr electricity gas water',
        onSelect: () => runAction(() => navigate('/billing/meter-readings')),
      });
    }
    if (canInvoice) {
      items.push(
        {
          id: 'ws-inv',
          title: 'Invoices & Monthly Billing',
          subtitle: 'Run rent roll & view INV- bills',
          icon: Receipt,
          iconClass: 'text-[#059669]',
          keywords: 'invoices billing inv rent roll',
          onSelect: () => runAction(() => navigate('/billing/invoices')),
        },
        {
          id: 'ws-dues',
          title: 'Dues & Aging',
          subtitle: 'Overdue balances & follow-ups',
          icon: Clock,
          iconClass: 'text-[#E11D48]',
          keywords: 'dues overdue aging unpaid',
          onSelect: () => runAction(() => navigate('/billing/dues')),
        }
      );
    }
    if (canPayment) {
      items.push({
        id: 'ws-pay',
        title: 'Collect Payment & Receipts',
        subtitle: 'FIFO payments & REC- receipts',
        icon: CreditCard,
        iconClass: 'text-[#059669]',
        keywords: 'payments receipts rec collect fifo',
        onSelect: () => runAction(() => navigate('/billing/payments')),
      });
    }
    if (isOwner) {
      items.push({
        id: 'ws-bt',
        title: 'Bill Types & Rates',
        subtitle: 'Utility tariffs & recurring charges',
        icon: SlidersHorizontal,
        iconClass: 'text-[#059669]',
        keywords: 'bill types rates tariffs',
        onSelect: () => runAction(() => navigate('/billing/bill-types')),
      });
    }
    if (canMaint) {
      items.push(
        {
          id: 'ws-mnt',
          title: 'Maintenance & Work Orders',
          subtitle: 'Tickets, mechanics & costs',
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          keywords: 'maintenance repair work order mnt',
          onSelect: () => runAction(() => navigate('/operations/maintenance')),
        },
        {
          id: 'ws-mec',
          title: 'Mechanics Directory',
          subtitle: 'Plumbers, electricians & skills',
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          keywords: 'mechanics technicians mec',
          onSelect: () => runAction(() => navigate('/operations/mechanics')),
        }
      );
    }
    if (canComplaint) {
      items.push({
        id: 'ws-cmp',
        title: 'Resident Complaints',
        subtitle: 'Grievances & management replies',
        icon: MessageSquareWarning,
        iconClass: 'text-[#E11D48]',
        keywords: 'complaints grievance cmp',
        onSelect: () => runAction(() => navigate('/operations/complaints')),
      });
    }
    if (canNotice) {
      items.push({
        id: 'ws-ntc',
        title: 'Notices & Announcements',
        subtitle: 'Building bulletins & advisories',
        icon: Megaphone,
        iconClass: 'text-[#D97706]',
        keywords: 'notices announcements ntc',
        onSelect: () => runAction(() => navigate('/operations/notices')),
      });
    }
    if (canExpense) {
      items.push({
        id: 'ws-exp',
        title: 'Property Expenses',
        subtitle: 'Operating & maintenance costs',
        icon: Wallet,
        iconClass: 'text-[#059669]',
        keywords: 'expenses cost exp',
        onSelect: () => runAction(() => navigate('/expenses')),
      });
    }
    if (canReport) {
      items.push({
        id: 'ws-rep',
        title: 'Reports',
        subtitle: 'Financial, occupancy & audit reports',
        icon: BarChart3,
        iconClass: 'text-[#7C3AED]',
        keywords: 'reports analytics csv print',
        onSelect: () => runAction(() => navigate('/reports')),
      });
    }
    if (isOwner) {
      items.push(
        {
          id: 'ws-stf',
          title: 'Staff & Roles',
          subtitle: 'Managers & RBAC permissions',
          icon: ShieldCheck,
          iconClass: 'text-[#0284C7]',
          keywords: 'staff roles permissions stf',
          onSelect: () => runAction(() => navigate('/staff')),
        },
        {
          id: 'ws-log',
          title: 'Activity Log',
          subtitle: 'Audit trail across workspace',
          icon: History,
          iconClass: 'text-[#7C3AED]',
          keywords: 'activity log audit',
          onSelect: () => runAction(() => navigate('/activity-log')),
        },
        {
          id: 'ws-lic',
          title: 'License & Settings',
          subtitle: 'Join Code, QR & plan renewal',
          icon: BadgeCheck,
          iconClass: 'text-[#7C3AED]',
          keywords: 'license settings join code qr',
          onSelect: () => runAction(() => navigate('/settings/license')),
        }
      );
    }
    items.push({
      id: 'ws-prof',
      title: 'My Profile',
      subtitle: 'Photo, contact info & password',
      icon: User,
      iconClass: 'text-[#0284C7]',
      keywords: 'profile account password',
      onSelect: () => runAction(() => navigate('/profile')),
    });
    return items;
  }, [
    isSuperAdmin,
    isTenant,
    superAdminData,
    tenantDue,
    tenantLease?.id,
    earliestUnpaidId,
    isOwner,
    isMaintenanceOnly,
    canBuild,
    canUnit,
    canTenant,
    canAgreement,
    canMeter,
    canInvoice,
    canPayment,
    canExpense,
    canMaint,
    canComplaint,
    canNotice,
    canReport,
    runAction,
    downloadPdf,
    navigate,
  ]);

  const trimmed = query.trim();

  const sections = useMemo(() => {
    const groups = [];

    if (!trimmed) {
      groups.push({
        label: isSuperAdmin ? 'Views & Actions' : 'Quick Navigation',
        items: quickPages.slice(0, 7),
      });
      if (isSuperAdmin) {
        const owners = Array.isArray(superAdminData?.owners) ? superAdminData.owners : [];
        if (owners.length > 0) {
          groups.push({
            label: 'Client Workspaces',
            items: owners.slice(0, 4).map((o) => ({
              id: `sa-own-top-${o.id}`,
              code: formatEntityId('license', o.license_id || o.id),
              title: o.workspace_name || o.name,
              subtitle: `${o.name}${o.join_code ? ` · ${o.join_code}` : ''}`,
              status: o.effective_status || o.license_status,
              icon: Building2,
              iconClass: 'text-[#0F766E]',
              onSelect: () => runAction(() => superAdminData?.onSelectOwner?.(o)),
            })),
          });
        }
      }
      return groups;
    }

    // Super Admin search
    if (isSuperAdmin) {
      const owners = Array.isArray(superAdminData?.owners) ? superAdminData.owners : [];
      const renewals = Array.isArray(superAdminData?.payments) ? superAdminData.payments : [];
      const plansList = Array.isArray(superAdminData?.plans) ? superAdminData.plans : [];
      const leadsList = Array.isArray(superAdminData?.inquiries) ? superAdminData.inquiries : [];

      const matchedOwners = owners
        .filter((o) =>
          matchesQuery(trimmed, [
            formatEntityId('license', o.license_id || o.id),
            `LIC-${o.license_id || o.id}`,
            o.workspace_name,
            o.workspace_slug,
            o.name,
            o.email,
            o.phone,
            o.join_code,
            o.effective_status,
            o.license_status,
          ])
        )
        .slice(0, 6)
        .map((o) => ({
          id: `sa-own-${o.id}`,
          code: formatEntityId('license', o.license_id || o.id),
          title: o.workspace_name || o.name,
          subtitle: `${o.name} · ${o.email}${o.join_code ? ` · ${o.join_code}` : ''}`,
          status: o.effective_status || o.license_status,
          icon: Building2,
          iconClass: 'text-[#0F766E]',
          onSelect: () => runAction(() => superAdminData?.onSelectOwner?.(o)),
        }));
      if (matchedOwners.length > 0) {
        groups.push({ label: 'Workspaces & Licenses', items: matchedOwners });
      }

      const matchedRenewals = renewals
        .filter((p) =>
          matchesQuery(trimmed, [
            formatEntityId('renewal', p.id),
            `RNW-${p.id}`,
            p.trx_id,
            p.workspace_name,
            p.owner_name,
            p.owner_email,
            p.status,
            p.amount,
          ])
        )
        .slice(0, 6)
        .map((p) => ({
          id: `sa-rnw-${p.id}`,
          code: formatEntityId('renewal', p.id),
          title: p.trx_id || formatEntityId('renewal', p.id),
          subtitle: `${p.workspace_name || p.owner_name || 'Workspace'} · ${formatMoney(p.amount)}`,
          status: p.status,
          icon: Wallet,
          iconClass: 'text-[#059669]',
          onSelect: () => runAction(() => superAdminData?.onSelectRenewal?.(p)),
        }));
      if (matchedRenewals.length > 0) {
        groups.push({ label: 'Maintenance Renewals', items: matchedRenewals });
      }

      const matchedPlans = plansList
        .filter((pl) => matchesQuery(trimmed, [pl.name, pl.slug, pl.badge_text, pl.tagline]))
        .map((pl) => ({
          id: `sa-plan-${pl.id}`,
          code: String(pl.slug || '').toUpperCase(),
          title: pl.name,
          subtitle: pl.is_custom
            ? 'Custom capacity & pricing'
            : `${formatMoney(pl.setup_fee)} setup · ${formatMoney(pl.yearly_fee)}/yr`,
          icon: SlidersHorizontal,
          iconClass: 'text-[#7C3AED]',
          onSelect: () => runAction(() => superAdminData?.onSelectPlan?.(pl)),
        }));
      if (matchedPlans.length > 0) {
        groups.push({ label: 'Plans & Pricing', items: matchedPlans });
      }

      const matchedLeads = leadsList
        .filter((inq) =>
          matchesQuery(trimmed, [
            formatEntityId('inquiry', inq.id),
            `INQ-${inq.id}`,
            inq.full_name,
            inq.phone,
            inq.building_name,
            inq.city,
            inq.status,
          ])
        )
        .slice(0, 5)
        .map((inq) => ({
          id: `sa-inq-${inq.id}`,
          code: formatEntityId('inquiry', inq.id),
          title: inq.full_name,
          subtitle: `${inq.phone}${inq.building_name ? ` · ${inq.building_name}` : ''}`,
          status: inq.status,
          icon: Bell,
          iconClass: 'text-[#D97706]',
          onSelect: () => runAction(() => superAdminData?.onSelectInquiry?.(inq)),
        }));
      if (matchedLeads.length > 0) {
        groups.push({ label: 'Setup Leads', items: matchedLeads });
      }

      const matchedPages = quickPages.filter((p) =>
        matchesQuery(trimmed, [p.title, p.subtitle, p.keywords])
      );
      if (matchedPages.length > 0) {
        groups.push({ label: 'Views & Actions', items: matchedPages });
      }
      return groups;
    }

    // Tenant search
    if (isTenant) {
      const matchedInvoices = cache.invoices
        .filter((inv) =>
          matchesQuery(trimmed, [
            inv.invoice_no,
            `INV-${inv.id}`,
            formatBillingMonth(inv.billing_month),
            inv.status,
            inv.total,
            inv.unit_no,
          ])
        )
        .slice(0, 5)
        .map((inv) => {
          const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
          const key = `t-inv-${inv.id}`;
          return {
            id: key,
            code: inv.invoice_no || `INV-${inv.id}`,
            title: formatBillingMonth(inv.billing_month),
            subtitle: `${formatMoney(inv.total)}${due > 0 ? ` · Due ${formatMoney(due)}` : ''}`,
            status: inv.status,
            icon: Receipt,
            iconClass: 'text-[#059669]',
            onSelect: () => runAction(() => navigate('/portal/invoices')),
            inlineActions: [
              {
                label: 'PDF',
                loading: downloadingKey === key,
                icon: Download,
                onClick: (e) => {
                  e.stopPropagation();
                  downloadPdf(
                    `/invoices/${inv.id}/pdf`,
                    `${inv.invoice_no || `INV-${inv.id}`}.pdf`,
                    key,
                    'Invoice PDF downloaded'
                  );
                },
              },
              ...(due > 0 && inv.status !== 'CANCELLED'
                ? [
                    {
                      label: 'Pay',
                      primary: true,
                      onClick: (e) => {
                        e.stopPropagation();
                        runAction(() => navigate(`/portal/invoices?pay=${inv.id}`));
                      },
                    },
                  ]
                : []),
            ],
          };
        });
      if (matchedInvoices.length > 0) {
        groups.push({ label: 'Bills & Invoices', items: matchedInvoices });
      }

      const matchedPayments = cache.payments
        .filter((p) =>
          matchesQuery(trimmed, [
            p.receipt_no,
            `REC-${p.id}`,
            p.invoice_no,
            getReceiptMethodLabel(p),
            formatDate(p.paid_on),
            p.amount,
          ])
        )
        .slice(0, 5)
        .map((p) => {
          const key = `t-rec-${p.id}`;
          return {
            id: key,
            code: p.receipt_no || `REC-${p.id}`,
            title: formatMoney(p.amount),
            subtitle: `${formatDate(p.paid_on)} · ${getReceiptMethodLabel(p)}`,
            icon: CheckCircle2,
            iconClass: 'text-[#059669]',
            onSelect: () => runAction(() => navigate('/portal/invoices')),
            inlineActions: [
              {
                label: 'PDF',
                loading: downloadingKey === key,
                icon: Download,
                onClick: (e) => {
                  e.stopPropagation();
                  downloadPdf(
                    `/payments/${p.id}/receipt/pdf`,
                    `${p.receipt_no || `REC-${p.id}`}.pdf`,
                    key,
                    'Receipt PDF downloaded'
                  );
                },
              },
            ],
          };
        });
      if (matchedPayments.length > 0) {
        groups.push({ label: 'Payment Receipts', items: matchedPayments });
      }

      const matchedMaint = cache.maintenance
        .filter((m) =>
          matchesQuery(trimmed, [
            formatEntityId('maintenance', m.id),
            `MNT-${m.id}`,
            m.title,
            m.category,
            m.status,
            m.mechanic_name,
            m.description,
          ])
        )
        .slice(0, 5)
        .map((m) => ({
          id: `t-mnt-${m.id}`,
          code: formatEntityId('maintenance', m.id),
          title: m.title || 'Repair Request',
          subtitle: `${m.category || ''}${m.mechanic_name ? ` · ${m.mechanic_name}` : ''}`,
          status: m.status,
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          onSelect: () => runAction(() => navigate('/portal/service-desk')),
        }));
      if (matchedMaint.length > 0) {
        groups.push({ label: 'Repairs', items: matchedMaint });
      }

      const notices = Array.isArray(portalSummary?.notices) ? portalSummary.notices : [];
      const matchedNotices = notices
        .filter((n) =>
          matchesQuery(trimmed, [formatEntityId('notice', n.id), `NTC-${n.id}`, n.title, n.body])
        )
        .slice(0, 5)
        .map((n) => ({
          id: `t-ntc-${n.id}`,
          code: formatEntityId('notice', n.id),
          title: n.title || 'Notice',
          subtitle: formatDate(n.publish_on),
          icon: Bell,
          iconClass: 'text-[#D97706]',
          onSelect: () =>
            runAction(() => {
              if (tenantData?.onOpenNotice) tenantData.onOpenNotice(n);
              else navigate('/portal/dashboard');
            }),
        }));
      if (matchedNotices.length > 0) {
        groups.push({ label: 'Building Notices', items: matchedNotices });
      }

      const matchedPages = quickPages.filter((p) =>
        matchesQuery(trimmed, [p.title, p.subtitle, p.keywords])
      );
      if (matchedPages.length > 0) {
        groups.push({ label: 'Quick Actions', items: matchedPages });
      }

      return groups;
    }

    // Workspace (Owner / Manager / Maintenance Staff)
    if (canBuild) {
      const matchedBuildings = cache.buildings
        .filter((b) =>
          matchesQuery(trimmed, [
            formatEntityId('building', b.id),
            `BLD-${b.id}`,
            b.name,
            b.address,
            b.district,
            b.upazila,
          ])
        )
        .slice(0, 5)
        .map((b) => ({
          id: `ws-bld-${b.id}`,
          code: formatEntityId('building', b.id),
          title: b.name || 'Building',
          subtitle: b.address || `${b.total_floors || 0} floors`,
          icon: Building2,
          iconClass: 'text-[#0F766E]',
          onSelect: () => runAction(() => navigate(`/buildings/${b.id}`)),
        }));
      if (matchedBuildings.length > 0) {
        groups.push({ label: 'Buildings', items: matchedBuildings });
      }
    }

    if (canUnit) {
      const matchedUnits = cache.units
        .filter((u) =>
          matchesQuery(trimmed, [
            formatEntityId('unit', u.id),
            `UNT-${u.id}`,
            u.unit_no,
            `Flat ${u.unit_no}`,
            u.building_name,
            u.tenant_name,
            u.status,
          ])
        )
        .slice(0, 5)
        .map((u) => ({
          id: `ws-unt-${u.id}`,
          code: formatEntityId('unit', u.id),
          title: `Flat ${u.unit_no}`,
          subtitle: `${u.building_name || ''}${u.tenant_name ? ` · ${u.tenant_name}` : ''} · ${formatMoney(u.base_rent || 0)}`,
          status: u.status,
          icon: DoorOpen,
          iconClass: 'text-[#0F766E]',
          onSelect: () => runAction(() => navigate('/units')),
        }));
      if (matchedUnits.length > 0) {
        groups.push({ label: 'Units', items: matchedUnits });
      }
    }

    if (canTenant) {
      const matchedTenants = cache.tenants
        .filter((t) =>
          matchesQuery(trimmed, [
            formatEntityId('tenant', t.id),
            `TEN-${t.id}`,
            t.full_name,
            t.phone,
            t.email,
            t.nid_number,
            t.unit_no,
            t.building_name,
          ])
        )
        .slice(0, 5)
        .map((t) => ({
          id: `ws-ten-${t.id}`,
          code: formatEntityId('tenant', t.id),
          title: t.full_name || 'Tenant',
          subtitle: `${t.phone || ''}${t.unit_no ? ` · Flat ${t.unit_no}` : ''}${t.building_name ? ` · ${t.building_name}` : ''}`,
          status: t.status,
          icon: Users,
          iconClass: 'text-[#0284C7]',
          onSelect: () => runAction(() => navigate(`/tenants/${t.id}`)),
        }));
      if (matchedTenants.length > 0) {
        groups.push({ label: 'Tenants', items: matchedTenants });
      }
    }

    if (canAgreement) {
      const matchedAgreements = cache.agreements
        .filter((a) =>
          matchesQuery(trimmed, [
            formatEntityId('agreement', a.id),
            `AGR-${a.id}`,
            a.tenant_name,
            a.unit_no,
            a.building_name,
            a.status,
          ])
        )
        .slice(0, 5)
        .map((a) => ({
          id: `ws-agr-${a.id}`,
          code: formatEntityId('agreement', a.id),
          title: `${a.tenant_name || 'Resident'} · Flat ${a.unit_no || ''}`,
          subtitle: `${a.building_name || ''} · ${formatMoney(a.monthly_rent || 0)}/mo`,
          status: a.status,
          icon: FileText,
          iconClass: 'text-[#0284C7]',
          onSelect: () => runAction(() => navigate(`/agreements/${a.id}`)),
        }));
      if (matchedAgreements.length > 0) {
        groups.push({ label: 'Agreements', items: matchedAgreements });
      }
    }

    if (canInvoice) {
      const matchedInvoices = cache.invoices
        .filter((i) =>
          matchesQuery(trimmed, [
            i.invoice_no,
            `INV-${i.id}`,
            i.tenant_name,
            i.unit_no,
            i.building_name,
            formatBillingMonth(i.billing_month),
            i.status,
            i.total,
          ])
        )
        .slice(0, 6)
        .map((i) => ({
          id: `ws-inv-${i.id}`,
          code: i.invoice_no || `INV-${i.id}`,
          title: i.tenant_name || formatBillingMonth(i.billing_month),
          subtitle: `${i.unit_no ? `Flat ${i.unit_no} · ` : ''}${formatMoney(i.total || 0)} · ${formatBillingMonth(i.billing_month)}`,
          status: i.status,
          icon: Receipt,
          iconClass: 'text-[#059669]',
          onSelect: () => runAction(() => navigate(`/billing/invoices/${i.id}`)),
        }));
      if (matchedInvoices.length > 0) {
        groups.push({ label: 'Invoices', items: matchedInvoices });
      }
    }

    if (canPayment) {
      const matchedPayments = cache.payments
        .filter((p) =>
          matchesQuery(trimmed, [
            p.receipt_no,
            `REC-${p.id}`,
            p.invoice_no,
            p.tenant_name,
            p.unit_no,
            p.method,
            p.reference_no,
            p.amount,
          ])
        )
        .slice(0, 6)
        .map((p) => ({
          id: `ws-rec-${p.id}`,
          code: p.receipt_no || `REC-${p.id}`,
          title: p.tenant_name || 'Payment Receipt',
          subtitle: `${formatDate(p.paid_on)} · ${formatMoney(p.amount || 0)} · ${formatPaymentMethod(p.method)}`,
          status: p.is_void ? 'VOID' : 'PAID',
          icon: CreditCard,
          iconClass: 'text-[#059669]',
          onSelect: () => runAction(() => navigate(`/billing/payments?receipt=${p.id}`)),
        }));
      if (matchedPayments.length > 0) {
        groups.push({ label: 'Receipts & Payments', items: matchedPayments });
      }
    }

    if (canMaint) {
      const matchedMaint = cache.maintenance
        .filter((m) =>
          matchesQuery(trimmed, [
            formatEntityId('maintenance', m.id),
            `MNT-${m.id}`,
            m.title,
            m.category,
            m.unit_no,
            m.building_name,
            m.mechanic_name,
            m.status,
            m.description,
          ])
        )
        .slice(0, 5)
        .map((m) => ({
          id: `ws-mnt-${m.id}`,
          code: formatEntityId('maintenance', m.id),
          title: m.title || 'Work Order',
          subtitle: `${m.unit_no ? `Flat ${m.unit_no} · ` : ''}${m.category || ''}${m.mechanic_name ? ` · ${m.mechanic_name}` : ''}`,
          status: m.status,
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          onSelect: () => runAction(() => navigate('/operations/maintenance')),
        }));
      if (matchedMaint.length > 0) {
        groups.push({ label: 'Maintenance', items: matchedMaint });
      }

      const matchedMechanics = cache.mechanics
        .filter((m) =>
          matchesQuery(trimmed, [
            formatEntityId('mechanic', m.id),
            `MEC-${m.id}`,
            m.name,
            m.skill,
            m.phone,
          ])
        )
        .slice(0, 4)
        .map((m) => ({
          id: `ws-mec-${m.id}`,
          code: formatEntityId('mechanic', m.id),
          title: m.name || 'Technician',
          subtitle: `${m.skill || 'General'}${m.phone ? ` · ${m.phone}` : ''}`,
          icon: Wrench,
          iconClass: 'text-[#D97706]',
          onSelect: () => runAction(() => navigate('/operations/mechanics')),
        }));
      if (matchedMechanics.length > 0) {
        groups.push({ label: 'Mechanics', items: matchedMechanics });
      }
    }

    if (canComplaint) {
      const matchedComplaints = cache.complaints
        .filter((c) =>
          matchesQuery(trimmed, [
            formatEntityId('complaint', c.id),
            `CMP-${c.id}`,
            c.subject,
            c.description,
            c.tenant_name,
            c.status,
          ])
        )
        .slice(0, 4)
        .map((c) => ({
          id: `ws-cmp-${c.id}`,
          code: formatEntityId('complaint', c.id),
          title: c.subject || 'Complaint',
          subtitle: `${c.tenant_name || 'Resident'} · ${formatDate(c.created_at)}`,
          status: c.status,
          icon: MessageSquareWarning,
          iconClass: 'text-[#E11D48]',
          onSelect: () => runAction(() => navigate('/operations/complaints')),
        }));
      if (matchedComplaints.length > 0) {
        groups.push({ label: 'Complaints', items: matchedComplaints });
      }
    }

    if (canNotice) {
      const matchedNotices = cache.notices
        .filter((n) =>
          matchesQuery(trimmed, [
            formatEntityId('notice', n.id),
            `NTC-${n.id}`,
            n.title,
            n.body,
            n.building_name,
          ])
        )
        .slice(0, 4)
        .map((n) => ({
          id: `ws-ntc-${n.id}`,
          code: formatEntityId('notice', n.id),
          title: n.title || 'Notice',
          subtitle: `${n.building_name || 'All Buildings'} · ${formatDate(n.publish_on)}`,
          icon: Megaphone,
          iconClass: 'text-[#D97706]',
          onSelect: () => runAction(() => navigate('/operations/notices')),
        }));
      if (matchedNotices.length > 0) {
        groups.push({ label: 'Notices', items: matchedNotices });
      }
    }

    if (canStaff) {
      const matchedStaff = cache.staff
        .filter((s) =>
          matchesQuery(trimmed, [
            formatEntityId('staff', s.id),
            `STF-${s.id}`,
            s.name,
            s.email,
            s.phone,
            s.role,
          ])
        )
        .slice(0, 4)
        .map((s) => ({
          id: `ws-stf-${s.id}`,
          code: formatEntityId('staff', s.id),
          title: s.name || 'Staff Member',
          subtitle: `${s.email || ''}${s.role ? ` · ${formatHumanLabel(s.role)}` : ''}`,
          status: s.is_active === false ? 'INACTIVE' : 'ACTIVE',
          icon: ShieldCheck,
          iconClass: 'text-[#0284C7]',
          onSelect: () => runAction(() => navigate('/staff')),
        }));
      if (matchedStaff.length > 0) {
        groups.push({ label: 'Staff', items: matchedStaff });
      }
    }

    const matchedPages = quickPages.filter((p) =>
      matchesQuery(trimmed, [p.title, p.subtitle, p.keywords])
    );
    if (matchedPages.length > 0) {
      groups.push({ label: 'Pages & Actions', items: matchedPages.slice(0, 5) });
    }

    // Prioritize exact/prefix entity ID matches (e.g. TEN-, BLD-, UNT-, INV-, REC-, AGR-)
    const upperQuery = trimmed.toUpperCase();
    const idPrefixMatch = upperQuery.match(/^(TEN|BLD|UNT|INV|REC|AGR|MNT|EXP|STF|CMP|NTC)-/);
    if (idPrefixMatch) {
      const prefix = idPrefixMatch[0];
      groups.forEach((g) => {
        g.items.sort((a, b) => {
          const aMatch = String(a.code || '').toUpperCase().startsWith(prefix) ? 0 : 1;
          const bMatch = String(b.code || '').toUpperCase().startsWith(prefix) ? 0 : 1;
          return aMatch - bMatch;
        });
      });
      groups.sort((a, b) => {
        const aHas = a.items.some((it) => String(it.code || '').toUpperCase().startsWith(prefix)) ? 0 : 1;
        const bHas = b.items.some((it) => String(it.code || '').toUpperCase().startsWith(prefix)) ? 0 : 1;
        return aHas - bHas;
      });
    }

    return groups;
  }, [
    trimmed,
    isSuperAdmin,
    isTenant,
    superAdminData,
    portalSummary?.notices,
    tenantData,
    quickPages,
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
    downloadingKey,
    downloadPdf,
    runAction,
    navigate,
  ]);

  const flatItems = useMemo(
    () => sections.flatMap((s) => s.items),
    [sections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  useEffect(() => {
    if (!open || flatItems.length === 0) return;
    if (activeIndex >= flatItems.length) {
      setActiveIndex(0);
      return;
    }
    const el = itemRefs.current.get(activeIndex);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open, flatItems.length]);

  const handleFocus = () => {
    setOpen(true);
    if (!isSuperAdmin) {
      loadIndex(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdown(false);
      desktopInputRef.current?.blur();
      mobileInputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter' && open && !loading && flatItems[activeIndex]) {
      e.preventDefault();
      flatItems[activeIndex].onSelect();
    }
  };

  const renderDropdownBody = () => {
    let runningIdx = 0;

    if (loading && trimmed && flatItems.length === 0) {
      return (
        <div className="px-4 py-6 flex items-center justify-center gap-2 text-[13px] font-medium text-[#334155]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
          Searching records…
        </div>
      );
    }

    if (!loading && flatItems.length === 0) {
      return (
        <div className="px-4 py-7 text-center space-y-2">
          <p className="text-[13px] font-medium text-[#334155]">
            No results found for{' '}
            <strong className="text-[#0F172A]">&ldquo;{trimmed}&rdquo;</strong>
          </p>
          {fetchErrors > 0 && (
            <button
              type="button"
              onClick={() => loadIndex(true)}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F766E] hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry loading records
            </button>
          )}
        </div>
      );
    }

    return (
      <>
        {loading && (
          <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-2 text-[11.5px] font-medium text-[#334155]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
            Loading records…
          </div>
        )}

        {fetchErrors > 0 && !loading && (
          <div className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-[11.5px] text-amber-900">
            <span>Some records couldn&apos;t load.</span>
            <button
              type="button"
              onClick={() => loadIndex(true)}
              className="inline-flex items-center gap-1 font-bold underline"
            >
              <RefreshCw className="h-3 w-3" /> Retry
            </button>
          </div>
        )}

        <div className="divide-y divide-[#F1F5F9]">
          {sections.map((section) => (
            <div key={section.label} className="p-2 space-y-0.5">
              <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
                {section.label}
              </div>
              {section.items.map((item) => {
                const idx = runningIdx;
                runningIdx += 1;
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      if (el) itemRefs.current.set(idx, el);
                      else itemRefs.current.delete(idx);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    role="option"
                    aria-selected={isActive}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors',
                      isActive ? 'bg-[#F1F5F9]' : 'hover:bg-[#F8FAFC]'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Icon className={cn('h-4 w-4 shrink-0', item.iconClass)} />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#0F172A] flex items-center gap-1.5 truncate">
                          {item.code && (
                            <span className="font-mono text-[11.5px] font-semibold text-[#0F766E] shrink-0">
                              {item.code}
                            </span>
                          )}
                          <span className="truncate">{item.title}</span>
                        </div>
                        {item.subtitle && (
                          <div className="text-[11.5px] text-[#64748B] truncate">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status && <StatusBadge status={item.status} />}
                      {Array.isArray(item.inlineActions) &&
                        item.inlineActions.map((act) => {
                          const ActIcon = act.icon;
                          return (
                            <button
                              key={act.label}
                              type="button"
                              onClick={act.onClick}
                              disabled={act.loading}
                              className={cn(
                                'h-7 px-2 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors',
                                act.primary
                                  ? 'bg-[#123B36] hover:bg-[#194E47] text-white'
                                  : 'border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#1E293B]'
                              )}
                            >
                              {act.loading ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                ActIcon && <ActIcon className="h-3 w-3" />
                              )}
                              {act.label}
                            </button>
                          );
                        })}
                      {!item.inlineActions && (
                        <ChevronRight
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-[#0F766E]' : 'text-[#94A3B8]'
                          )}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Desktop Real Inline Topbar Search Input */}
      <div className="hidden lg:block relative w-[260px] xl:w-[340px]">
        <div
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-lg border transition-colors',
            isDark
              ? 'bg-[#184741] border-[#265E56] focus-within:border-[#17CF97]'
              : 'bg-[#F8FAFC] border-[#E2E8F0] focus-within:bg-white focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/15'
          )}
        >
          <Search
            className={cn(
              'h-3.5 w-3.5 shrink-0',
              isDark ? 'text-[#A9C9C7]' : 'text-[#64748B]'
            )}
          />
          <input
            ref={desktopInputRef}
            type="text"
            value={query}
            onFocus={handleFocus}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!open) setOpen(true);
              if (!isSuperAdmin) loadIndex(false);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Global search"
            className={cn(
              'flex-1 bg-transparent text-[12.5px] outline-none min-w-0',
              isDark
                ? 'text-white placeholder:text-[#A9C9C7]'
                : 'text-[#0F172A] placeholder:text-[#64748B]'
            )}
          />
          {loading ? (
            <Loader2
              className={cn(
                'h-3.5 w-3.5 animate-spin shrink-0',
                isDark ? 'text-[#17CF97]' : 'text-[#0F766E]'
              )}
            />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  desktopInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className={cn(
                  'h-5 w-5 rounded flex items-center justify-center shrink-0',
                  isDark
                    ? 'text-[#D1E5E4] hover:bg-[#244D4D]'
                    : 'text-[#64748B] hover:bg-[#F1F5F9]'
                )}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>

        {/* Desktop Anchored Dropdown Directly Underneath Input */}
        {open && (
          <div
            role="listbox"
            className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white text-[#0F172A] rounded-xl border border-[#E2E8F0] shadow-lg max-h-[420px] overflow-y-auto"
          >
            {renderDropdownBody()}
          </div>
        )}
      </div>

      {/* Mobile Compact Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setMobileExpanded(true);
          setOpen(true);
          if (!isSuperAdmin) loadIndex(false);
          setTimeout(() => mobileInputRef.current?.focus(), 30);
        }}
        title="Search"
        aria-label="Open search"
        className={cn(
          'md:hidden h-9 w-9 rounded-lg border flex items-center justify-center transition-colors',
          isDark
            ? 'bg-[#184741] border-[#265E56] text-[#17CF97]'
            : 'bg-white border-[#E5E7EB] text-[#475569] hover:text-[#0F766E]'
        )}
      >
        <Search className="h-4 w-4" />
      </button>

      {/* Mobile Inline Expanded Topbar Search Strip (No Dark Modal Backdrop) */}
      {mobileExpanded && (
        <>
          <div
            className={cn(
              'md:hidden fixed top-0 inset-x-0 h-[58px] z-50 px-3 flex items-center gap-2 border-b shadow-sm',
              isDark
                ? 'bg-[#0E2620] border-[#265E56]'
                : 'bg-white border-[#E5E7EB]'
            )}
          >
            <Search
              className={cn(
                'h-4 w-4 shrink-0',
                isDark ? 'text-[#17CF97]' : 'text-[#64748B]'
              )}
            />
            <input
              ref={mobileInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!open) setOpen(true);
                if (!isSuperAdmin) loadIndex(false);
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label="Mobile global search"
              className={cn(
                'flex-1 bg-transparent text-[14px] outline-none min-w-0',
                isDark
                  ? 'text-white placeholder:text-[#A9C9C7]'
                  : 'text-[#0F172A] placeholder:text-[#64748B]'
              )}
            />
            {loading && (
              <Loader2
                className={cn(
                  'h-4 w-4 animate-spin shrink-0',
                  isDark ? 'text-[#17CF97]' : 'text-[#0F766E]'
                )}
              />
            )}
            <button
              type="button"
              onClick={() => closeDropdown(true)}
              aria-label="Close search"
              className={cn(
                'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                isDark
                  ? 'text-[#E2F1F0] hover:bg-[#1A3E3E]'
                  : 'text-[#334155] hover:bg-[#F1F5F9]'
              )}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            role="listbox"
            className="md:hidden fixed top-[62px] inset-x-2 z-50 bg-white text-[#0F172A] rounded-xl border border-[#E2E8F0] shadow-xl max-h-[70vh] overflow-y-auto"
          >
            {renderDropdownBody()}
          </div>
        </>
      )}
    </div>
  );
}

export default TopbarSearch;
