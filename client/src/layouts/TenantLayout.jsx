import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import api from '@/api/axios';
import {
  Home,
  FileText,
  Receipt,
  Wrench,
  User,
  LogOut,
  ShieldCheck,
  ArrowLeft,
  LayoutDashboard,
  KeyRound,
  Menu,
  X,
  CreditCard,
  Search,
  Download,
  Bell,
  ChevronRight,
  Loader2,
  CheckCircle2,
  ArrowRight,
  UserCog,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  cn,
  formatBillingMonth,
  formatDate,
  formatEntityId,
  formatHumanLabel,
  formatMoney,
  formatPaymentMethod,
  getDocumentUrl,
} from '@/lib/utils';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PAGE_META = [
  {
    match: (p) => p === '/portal/dashboard',
    title: 'Resident Dashboard',
    subtitle: 'Your rent status, monthly bills, repair progress and building notices at a glance',
  },
  {
    match: (p) => p === '/portal/lease',
    title: 'My Lease & Meters',
    subtitle: 'Active rental terms, deposit ledger, utility tariffs and meter reading history',
  },
  {
    match: (p) => p === '/portal/invoices',
    title: 'Bills & Receipts',
    subtitle: 'Review monthly invoices, pay dues via the online sandbox and download PDF receipts',
  },
  {
    match: (p) => p === '/portal/service-desk',
    title: 'Service Desk',
    subtitle: 'Report apartment repairs with photos, track status live and send private complaints',
  },
  {
    match: (p) => p === '/portal/profile',
    title: 'My Profile',
    subtitle: 'Manage your profile photo, contact info, emergency contact and password',
  },
  {
    match: (p) => p === '/portal/onboarding',
    title: 'Onboarding & Verification',
    subtitle: 'Complete your identity verification to unlock your resident workspace',
  },
];

function formatTopbarDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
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

export default function TenantLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('hb-tenant-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [portalSummary, setPortalSummary] = useState(null);

  // Global Quick Search (Command Modal) State
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchData, setSearchData] = useState({
    invoices: [],
    payments: [],
    maintenance: [],
  });
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [downloadingKey, setDownloadingKey] = useState(null);

  const isVerified = user?.role === 'OWNER' || user?.tenant_status === 'ACTIVE';

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo_url]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  const loadSummary = useCallback(async () => {
    if (!isVerified || user?.role !== 'TENANT') {
      setPortalSummary(null);
      return;
    }
    try {
      const res = await api.get('/portal/dashboard');
      setPortalSummary(res?.data || null);
    } catch {
      // Non-blocking: sidebar badges & residence pill degrade cleanly without toast noise
    }
  }, [isVerified, user?.role]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const loadSearchIndex = useCallback(async () => {
    if (!isVerified || user?.role !== 'TENANT') return;
    try {
      setSearchLoading(true);
      const [invRes, payRes, maintRes] = await Promise.allSettled([
        api.get('/portal/invoices'),
        api.get('/portal/payments'),
        api.get('/portal/maintenance'),
      ]);

      const invRaw = invRes.status === 'fulfilled' ? invRes.value?.data : [];
      const payRaw = payRes.status === 'fulfilled' ? payRes.value?.data : [];
      const maintRaw = maintRes.status === 'fulfilled' ? maintRes.value?.data : [];

      setSearchData({
        invoices: Array.isArray(invRaw) ? invRaw : Array.isArray(invRaw?.data) ? invRaw.data : [],
        payments: (Array.isArray(payRaw) ? payRaw : Array.isArray(payRaw?.data) ? payRaw.data : []).filter(
          (p) => !p.is_void
        ),
        maintenance: Array.isArray(maintRaw)
          ? maintRaw
          : Array.isArray(maintRaw?.data)
            ? maintRaw.data
            : [],
      });
    } finally {
      setSearchLoading(false);
    }
  }, [isVerified, user?.role]);

  useEffect(() => {
    if (searchOpen) {
      loadSearchIndex();
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen, loadSearchIndex]);

  // Global Ctrl+K / Cmd+K shortcut across ALL portal tabs
  useEffect(() => {
    if (!isVerified) return;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVerified]);

  const downloadBlob = async (urlPath, filename, key, successMsg) => {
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
  };

  if (user?.role === 'TENANT' && !isVerified && location.pathname !== '/portal/onboarding') {
    return <Navigate to="/portal/onboarding" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSidebarToggle = () => {
    if (window.innerWidth < 1024) {
      setMobileDrawerOpen((prev) => !prev);
      return;
    }
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hb-tenant-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const lease = portalSummary?.lease || null;
  const tenantRecord = portalSummary?.tenant || null;
  const financials = portalSummary?.financials || {};
  const unpaidCount = Number(financials.unpaid_invoices_count || 0);
  const totalDue = Number(financials.total_outstanding_dues || 0);
  const earliestUnpaidId = portalSummary?.unpaid_invoices?.[0]?.id || null;
  const openRequestsCount =
    Number(portalSummary?.open_maintenance_count || 0) +
    Number(portalSummary?.open_complaints_count || 0);

  const navSections = useMemo(() => {
    if (!isVerified) {
      return [
        {
          title: 'ONBOARDING',
          items: [
            {
              label: 'Verification',
              path: '/portal/onboarding',
              icon: ShieldCheck,
              iconColor: 'text-[#2DD4BF]',
            },
          ],
        },
      ];
    }
    return [
      {
        title: 'MY HOME',
        items: [
          {
            label: 'Dashboard',
            path: '/portal/dashboard',
            icon: Home,
            iconColor: 'text-[#2DD4BF]',
          },
          {
            label: 'My Lease & Meters',
            path: '/portal/lease',
            icon: FileText,
            iconColor: 'text-[#38BDF8]',
          },
        ],
      },
      {
        title: 'FINANCE',
        items: [
          {
            label: 'Bills & Receipts',
            path: '/portal/invoices',
            icon: Receipt,
            iconColor: 'text-[#34D399]',
            badge: unpaidCount > 0 ? unpaidCount : null,
            badgeTone: 'rose',
          },
        ],
      },
      {
        title: 'SUPPORT',
        items: [
          {
            label: 'Service Desk',
            path: '/portal/service-desk',
            icon: Wrench,
            iconColor: 'text-[#FBBF24]',
            badge: openRequestsCount > 0 ? openRequestsCount : null,
            badgeTone: 'amber',
          },
        ],
      },
      {
        title: 'ACCOUNT',
        items: [
          {
            label: 'My Profile',
            path: '/portal/profile',
            icon: User,
            iconColor: 'text-[#38BDF8]',
          },
        ],
      },
    ];
  }, [isVerified, unpaidCount, openRequestsCount]);

  const mobileTabs = useMemo(() => {
    if (!isVerified) return [];
    return [
      { label: 'Home', path: '/portal/dashboard', icon: Home },
      { label: 'Lease', path: '/portal/lease', icon: FileText },
      {
        label: 'Bills',
        path: '/portal/invoices',
        icon: Receipt,
        count: unpaidCount > 0 ? unpaidCount : 0,
        tone: 'rose',
      },
      {
        label: 'Service',
        path: '/portal/service-desk',
        icon: Wrench,
        count: openRequestsCount > 0 ? openRequestsCount : 0,
        tone: 'amber',
      },
      { label: 'Profile', path: '/portal/profile', icon: User },
    ];
  }, [isVerified, unpaidCount, openRequestsCount]);

  const pageMeta =
    PAGE_META.find((m) => m.match(location.pathname)) || PAGE_META[0];

  const workspaceName =
    portalSummary?.workspace_name || user?.workspace_name || 'Resident Portal';
  const displayName = tenantRecord?.full_name || user?.name || 'Resident';
  const avatarUrl = tenantRecord?.photo_url || user?.photo_url || null;
  const showAvatarImg = Boolean(avatarUrl && !avatarFailed);
  const tenantCode = tenantRecord?.id ? formatEntityId('tenant', tenantRecord.id) : null;
  const agreementCode = lease?.id ? formatEntityId('agreement', lease.id) : null;

  const initials = String(displayName)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const payDeepLink = earliestUnpaidId
    ? `/portal/invoices?pay=${earliestUnpaidId}`
    : '/portal/invoices';

  const quickActions = useMemo(() => {
    const items = [];
    if (totalDue > 0) {
      items.push({
        id: 'qa-pay',
        label: `Pay Rent (${formatMoney(totalDue)})`,
        meta: 'Open online payment sandbox',
        icon: CreditCard,
        iconClass: 'text-[#059669]',
        keywords: 'pay rent bill due bkash nagad card bank',
        onSelect: () => {
          setSearchOpen(false);
          navigate(payDeepLink);
        },
      });
    }
    if (lease?.id) {
      items.push({
        id: 'qa-agreement',
        label: 'Download Agreement PDF',
        meta: `${agreementCode || 'Lease'} · Official tenancy copy`,
        icon: Download,
        iconClass: 'text-[#147A6E]',
        keywords: 'download agreement lease pdf contract',
        onSelect: () => {
          downloadBlob(
            `/agreements/${lease.id}/pdf`,
            `Agreement-${agreementCode || lease.id}.pdf`,
            'qa-agreement',
            'Agreement PDF downloaded'
          );
        },
      });
    }
    items.push(
      {
        id: 'qa-repair',
        label: 'Request Repair',
        meta: 'Open Service Desk & attach a photo',
        icon: Wrench,
        iconClass: 'text-[#D97706]',
        keywords: 'repair maintenance plumber electrician complaint ticket',
        onSelect: () => {
          setSearchOpen(false);
          navigate('/portal/service-desk');
        },
      },
      {
        id: 'qa-lease',
        label: 'My Lease & Meters',
        meta: 'Deposit ledger, tariffs & MTR- readings',
        icon: FileText,
        iconClass: 'text-[#0284C7]',
        keywords: 'lease deposit meter reading mtr electricity utility',
        onSelect: () => {
          setSearchOpen(false);
          navigate('/portal/lease');
        },
      },
      {
        id: 'qa-bills',
        label: 'Bills & Receipts',
        meta: 'All INV- invoices & REC- payment receipts',
        icon: Receipt,
        iconClass: 'text-[#059669]',
        keywords: 'bills invoices receipts rec inv history payment',
        onSelect: () => {
          setSearchOpen(false);
          navigate('/portal/invoices');
        },
      },
      {
        id: 'qa-profile',
        label: 'Edit Profile',
        meta: 'Photo, phone, emergency contact & password',
        icon: UserCog,
        iconClass: 'text-[#0284C7]',
        keywords: 'profile photo phone emergency contact password nid',
        onSelect: () => {
          setSearchOpen(false);
          navigate('/portal/profile');
        },
      }
    );
    return items;
  }, [totalDue, lease?.id, agreementCode, payDeepLink, navigate]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const commandResults = useMemo(() => {
    const noticesSource = Array.isArray(portalSummary?.notices) ? portalSummary.notices : [];
    if (!trimmedQuery) {
      return {
        invoices: [],
        payments: [],
        maintenance: [],
        notices: [],
        actions: quickActions,
        total: quickActions.length,
      };
    }

    const invoices = searchData.invoices
      .filter((inv) =>
        `${inv.invoice_no || ''} ${formatEntityId('invoice', inv.id)} ${formatBillingMonth(inv.billing_month)} ${inv.status || ''} ${inv.total || ''}`
          .toLowerCase()
          .includes(trimmedQuery)
      )
      .slice(0, 5);

    const payments = searchData.payments
      .filter((p) =>
        `${p.receipt_no || ''} ${getReceiptMethodLabel(p)} ${p.invoice_no || ''} ${p.amount || ''} ${formatDate(p.paid_on)}`
          .toLowerCase()
          .includes(trimmedQuery)
      )
      .slice(0, 5);

    const maintenance = searchData.maintenance
      .filter((m) =>
        `${formatEntityId('maintenance', m.id)} ${m.title || ''} ${m.category || ''} ${m.status || ''} ${m.mechanic_name || ''} ${m.description || ''}`
          .toLowerCase()
          .includes(trimmedQuery)
      )
      .slice(0, 5);

    const notices = noticesSource
      .filter((n) =>
        `${formatEntityId('notice', n.id)} ${n.title || ''} ${n.body || ''}`
          .toLowerCase()
          .includes(trimmedQuery)
      )
      .slice(0, 5);

    const actions = quickActions.filter((a) =>
      `${a.label} ${a.meta} ${a.keywords}`.toLowerCase().includes(trimmedQuery)
    );

    return {
      invoices,
      payments,
      maintenance,
      notices,
      actions,
      total: invoices.length + payments.length + maintenance.length + notices.length + actions.length,
    };
  }, [trimmedQuery, searchData, portalSummary?.notices, quickActions]);

  const outletContext = useMemo(
    () => ({
      refreshPortalSummary: loadSummary,
      portalSummary,
    }),
    [loadSummary, portalSummary]
  );

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#F4F7FA]">
      {/* Mobile Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B1F1F]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Dark-Teal Persistent Sidebar */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col shrink-0 bg-[#122D2D] text-white border-r border-[#1F4242] transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[236px]',
          mobileDrawerOpen ? 'translate-x-0 w-[252px]' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-[58px] shrink-0 px-3.5 flex items-center justify-between gap-2 border-b border-[#1F4242]">
          <Link
            to={isVerified ? '/portal/dashboard' : '/portal/onboarding'}
            className={cn(
              'flex items-center gap-2.5 min-w-0',
              sidebarCollapsed && 'lg:justify-center lg:w-full'
            )}
          >
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            <div className={cn('min-w-0', sidebarCollapsed && 'lg:hidden')}>
              <div className="text-[14.5px] font-bold text-white leading-tight truncate">
                HomeBase
              </div>
              <div className="text-[10.5px] text-[#C4DFDE] leading-tight truncate">
                {workspaceName}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-[#D1E5E4] hover:bg-[#1A3E3E]"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pinned Residence Context Pill */}
        {lease && (
          <div className={cn('px-3 pt-3', sidebarCollapsed && 'lg:hidden')}>
            <Link
              to="/portal/lease"
              className="block rounded-xl bg-[#183939] border border-[#244E4E] hover:border-[#17CF97]/40 px-3 py-2.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[#17CF97]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#17CF97]" />
                  Active Flat
                </span>
                {agreementCode && (
                  <span className="font-mono text-[10px] font-semibold text-[#C4DFDE]">
                    {agreementCode}
                  </span>
                )}
              </div>
              <div className="text-[12.5px] font-bold text-white truncate mt-1">
                Flat {lease.unit_no}
              </div>
              <div className="text-[11px] text-[#C4DFDE] truncate">
                {lease.building_name}
              </div>
            </Link>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div
                className={cn(
                  'px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#A9C9C7]',
                  sidebarCollapsed && 'lg:hidden'
                )}
              >
                {section.title}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={cn(
                      'relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-medium transition-colors',
                      sidebarCollapsed && 'lg:justify-center lg:px-0',
                      isActive
                        ? 'bg-[#147A6E] text-white shadow-sm'
                        : 'text-[#E2F1F0] hover:bg-[#1A3E3E] hover:text-white'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-white' : item.iconColor
                      )}
                    />
                    <span
                      className={cn(
                        'truncate flex-1',
                        sidebarCollapsed && 'lg:hidden'
                      )}
                    >
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={cn(
                          'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10.5px] font-bold tabular-nums',
                          item.badgeTone === 'rose'
                            ? 'bg-rose-500 text-white'
                            : 'bg-amber-400 text-[#0F172A]',
                          sidebarCollapsed &&
                            'lg:absolute lg:top-1 lg:right-1 lg:min-w-[16px] lg:h-4 lg:px-1 lg:text-[9px]'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}

          {user?.role === 'OWNER' && (
            <div className="pt-2 border-t border-[#1F4242]">
              <Link
                to="/dashboard"
                title={sidebarCollapsed ? 'Owner Dashboard' : undefined}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-medium text-[#D1E5E4] hover:bg-[#1A3E3E] hover:text-white transition-colors',
                  sidebarCollapsed && 'lg:justify-center lg:px-0'
                )}
              >
                <ArrowLeft className="h-4 w-4 text-[#17CF97] shrink-0" />
                <span className={cn('truncate', sidebarCollapsed && 'lg:hidden')}>
                  Owner Dashboard
                </span>
              </Link>
            </div>
          )}
        </nav>

        {/* Sidebar Footer User Card */}
        <div className="shrink-0 border-t border-[#1F4242] p-3">
          <div
            className={cn(
              'flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:gap-2'
            )}
          >
            <Link
              to={isVerified ? '/portal/profile' : '/portal/onboarding'}
              className={cn(
                'flex items-center gap-2.5 min-w-0 flex-1 rounded-lg p-1 hover:bg-[#1A3E3E] transition-colors',
                sidebarCollapsed && 'lg:flex-none lg:justify-center'
              )}
              title={displayName}
            >
              {showAvatarImg ? (
                <img
                  src={getDocumentUrl(avatarUrl)}
                  alt={displayName}
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 rounded-full object-cover border border-[#17CF97]/40 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#147A6E] text-white font-bold flex items-center justify-center text-xs shrink-0">
                  {initials}
                </div>
              )}
              <div className={cn('min-w-0 flex-1', sidebarCollapsed && 'lg:hidden')}>
                <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                  {displayName}
                </div>
                <div className="text-[10.5px] text-[#C4DFDE] truncate leading-tight mt-0.5 font-mono">
                  {user?.role === 'OWNER'
                    ? 'Owner Preview'
                    : tenantCode || 'Resident'}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="h-8 w-8 rounded-lg border border-[#244D4D] flex items-center justify-center text-[#FB7185] hover:text-white hover:bg-[#1A3E3E] transition-colors shrink-0"
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Fluid Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky White Topbar */}
        <header className="h-[58px] shrink-0 sticky top-0 z-30 bg-white border-b border-[#E5EAEB] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-8 w-8 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] flex items-center justify-center text-[#334155] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <h1 className="text-[15.5px] sm:text-[16px] font-bold text-[#0F172A] leading-tight truncate">
                {pageMeta.title}
              </h1>
              <p className="text-[11.5px] text-[#475569] leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Global Quick Search Trigger (All 5 Portal Pages) */}
          {isVerified && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center justify-between gap-3 h-9 px-3 w-[230px] lg:w-[290px] xl:w-[340px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white hover:border-[#147A6E] text-[12.5px] text-[#475569] transition-colors shrink-0"
              aria-label="Open quick search"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
                <span className="truncate">Search bills, REC-, MNT-, notices…</span>
              </span>
              <kbd className="inline-flex items-center rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#334155] shrink-0">
                Ctrl K
              </kbd>
            </button>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {isVerified && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                title="Search (Ctrl+K)"
                aria-label="Search"
                className="md:hidden h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F0FDFA] flex items-center justify-center text-[#147A6E]"
              >
                <Search className="h-4 w-4" />
              </button>
            )}

            <span className="hidden xl:inline-block text-[12px] font-medium text-[#475569] tabular-nums mr-1">
              {formatTopbarDate(new Date())}
            </span>

            {isVerified &&
              totalDue > 0 &&
              location.pathname !== '/portal/invoices' && (
                <Link
                  to={payDeepLink}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold transition-colors whitespace-nowrap"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Pay {formatMoney(totalDue)}
                </Link>
              )}

            {user?.role === 'OWNER' && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex h-8 items-center gap-1.5 text-xs border-[#D4DCDF] text-[#334155]"
              >
                <Link to="/dashboard">
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#147A6E]" />
                  <span>Owner View</span>
                </Link>
              </Button>
            )}

            <div className="rounded-lg border border-[#E5EAEB] bg-white">
              <NotificationsDropdown iconClassName="text-[#D97706]" />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F0FDFA] flex items-center justify-center text-[#147A6E] overflow-hidden transition-colors"
                >
                  {showAvatarImg ? (
                    <img
                      src={getDocumentUrl(avatarUrl)}
                      alt={displayName}
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold text-[#0F172A]">{displayName}</p>
                  <p className="text-xs text-[#475569] truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isVerified && (
                  <DropdownMenuItem asChild>
                    <Link to="/portal/profile" className="gap-2 cursor-pointer text-xs">
                      <User className="h-4 w-4 text-[#0284C7]" /> My Profile
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer text-xs"
                >
                  <KeyRound className="h-4 w-4 text-[#D97706]" /> Change Password
                </DropdownMenuItem>
                {user?.role === 'OWNER' && (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="gap-2 cursor-pointer text-xs">
                      <LayoutDashboard className="h-4 w-4 text-[#147A6E]" /> Return to Owner Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#E11D48] gap-2 cursor-pointer text-xs"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Full-Width Fluid Main Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#F4F7FA] p-4 sm:p-5 lg:p-6 pb-20 md:pb-6">
          <div className="w-full max-w-[1600px] mx-auto">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>

      {/* Thumb-Friendly Mobile Bottom Navigation Bar */}
      {isVerified && mobileTabs.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5EAEB] grid grid-cols-5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname === tab.path;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  'relative min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-colors',
                  isActive ? 'text-[#147A6E]' : 'text-[#475569]'
                )}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#147A6E]" />
                )}
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {tab.count > 0 && (
                    <span
                      className={cn(
                        'absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center',
                        tab.tone === 'rose'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-[#0F172A]'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </div>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Global Command / Quick Search Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden rounded-2xl border-[#E2E8F0] bg-white">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2E8F0] pr-12">
            <Search className="h-4.5 w-4.5 text-[#147A6E] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bills (INV-), receipts (REC-), repairs (MNT-), notices…"
              aria-label="Global portal search"
              className="flex-1 bg-transparent text-[14px] text-[#0F172A] placeholder:text-slate-500 outline-none min-w-0"
            />
            {searchLoading && <Loader2 className="h-4 w-4 animate-spin text-[#147A6E] shrink-0" />}
            {searchQuery && !searchLoading && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="h-6 w-6 rounded hover:bg-[#F1F5F9] flex items-center justify-center text-[#334155]"
                aria-label="Clear search query"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-[#EEF2F6]">
            {commandResults.total === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-[#475569]">
                No matches found for{' '}
                <strong className="text-[#0F172A]">&ldquo;{searchQuery.trim()}&rdquo;</strong>.
              </div>
            ) : (
              <>
                {commandResults.invoices.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                      Bills &amp; Invoices
                    </div>
                    {commandResults.invoices.map((inv) => {
                      const due = Math.max(0, Number(inv.total) - Number(inv.paid_amount));
                      const key = `inv-${inv.id}`;
                      return (
                        <div
                          key={key}
                          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('/portal/invoices');
                            }}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                          >
                            <Receipt className="h-4 w-4 text-[#059669] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-[#0F172A] flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[#0F766E]">
                                  {inv.invoice_no || formatEntityId('invoice', inv.id)}
                                </span>
                                <span className="font-medium text-[#475569]">
                                  {formatBillingMonth(inv.billing_month)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[12.5px] font-bold text-[#0F172A] tabular-nums">
                              {formatMoney(inv.total)}
                            </span>
                            <StatusBadge status={inv.status} />
                            <button
                              type="button"
                              onClick={() =>
                                downloadBlob(
                                  `/invoices/${inv.id}/pdf`,
                                  `${inv.invoice_no || `INV-${inv.id}`}.pdf`,
                                  key,
                                  'Invoice PDF downloaded'
                                )
                              }
                              disabled={downloadingKey === key}
                              title="Download Invoice PDF"
                              className="h-7 px-2 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#059669] inline-flex items-center gap-1"
                            >
                              {downloadingKey === key ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              PDF
                            </button>
                            {due > 0 && inv.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  navigate(`/portal/invoices?pay=${inv.id}`);
                                }}
                                className="h-7 px-2.5 rounded-md bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[11px] font-semibold"
                              >
                                Pay
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {commandResults.payments.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                      Payment Receipts
                    </div>
                    {commandResults.payments.map((p) => {
                      const key = `rec-${p.id}`;
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />
                            <div className="min-w-0">
                              <div className="font-mono text-[13px] font-bold text-[#0F172A] truncate">
                                {p.receipt_no || `REC-${p.id}`}
                              </div>
                              <div className="text-[11.5px] text-[#475569] truncate">
                                {formatDate(p.paid_on)} · {getReceiptMethodLabel(p)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[12.5px] font-bold text-[#059669] tabular-nums">
                              {formatMoney(p.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                downloadBlob(
                                  `/payments/${p.id}/receipt/pdf`,
                                  `${p.receipt_no || `REC-${p.id}`}.pdf`,
                                  key,
                                  'Receipt PDF downloaded'
                                )
                              }
                              disabled={downloadingKey === key}
                              className="h-7 px-2.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#ECFDF5] text-[11px] font-semibold text-[#059669] inline-flex items-center gap-1"
                            >
                              {downloadingKey === key ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              PDF
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {commandResults.maintenance.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                      Repairs
                    </div>
                    {commandResults.maintenance.map((m) => (
                      <button
                        key={`mnt-${m.id}`}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/portal/service-desk');
                        }}
                        className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Wrench className="h-4 w-4 text-[#D97706] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0F172A] truncate">
                              <span className="font-mono text-[#0F766E] mr-2">
                                {formatEntityId('maintenance', m.id)}
                              </span>
                              {m.title}
                            </div>
                            <div className="text-[11.5px] text-[#475569] truncate">
                              {m.category}
                              {m.mechanic_name ? ` · ${m.mechanic_name}` : ''}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={m.status} label={formatHumanLabel(m.status)} />
                      </button>
                    ))}
                  </div>
                )}

                {commandResults.notices.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                      Building Notices
                    </div>
                    {commandResults.notices.map((n) => (
                      <button
                        key={`ntc-${n.id}`}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setSelectedNotice(n);
                        }}
                        className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Bell className="h-4 w-4 text-[#D97706] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[#0F172A] truncate">
                              <span className="font-mono text-[#0F766E] mr-2">
                                {formatEntityId('notice', n.id)}
                              </span>
                              {n.title}
                            </div>
                            <div className="text-[11.5px] text-[#475569]">
                              {formatDate(n.publish_on)}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#475569] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {commandResults.actions.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#334155]">
                      Quick Actions
                    </div>
                    {commandResults.actions.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onSelect}
                          className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F8FAFC]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className={cn('h-4 w-4 shrink-0', item.iconClass)} />
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-[#0F172A]">
                                {item.label}
                              </div>
                              <div className="text-[11.5px] text-[#475569] truncate">
                                {item.meta}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[#475569] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="px-4 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[11px] font-medium text-[#475569]">
            <span>Search across all portal sections</span>
            <span>Esc to close</span>
          </div>
        </DialogContent>
      </Dialog>

      {/* Notice Reader Modal (for notices opened from Global Search) */}
      <Dialog
        open={Boolean(selectedNotice)}
        onOpenChange={(open) => !open && setSelectedNotice(null)}
      >
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl border-[#EEF2F6]">
          <DialogHeader className="px-6 py-4 border-b border-[#EEF2F6]">
            <div className="flex items-center gap-2 flex-wrap pr-6">
              {selectedNotice && (
                <span className="inline-flex items-center rounded-md bg-[#E6F4F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] border border-[#147A6E]/20">
                  {formatEntityId('notice', selectedNotice.id)}
                </span>
              )}
              {selectedNotice?.is_pinned && <StatusBadge status="ACTIVE" label="Pinned" />}
            </div>
            <DialogTitle className="text-[16px] font-bold text-[#0F172A] mt-1">
              {selectedNotice?.title}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {selectedNotice?.building_name || 'All Buildings'} · Published{' '}
              {formatDate(selectedNotice?.publish_on)}
              {selectedNotice?.expires_on ? ` · Expires ${formatDate(selectedNotice.expires_on)}` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            <p className="whitespace-pre-line text-[13px] text-[#334155] leading-relaxed">
              {selectedNotice?.body}
            </p>
          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-[#EEF2F6]">
            <Button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white rounded-lg"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChangePasswordModal open={passwordModalOpen} onOpenChange={setPasswordModalOpen} />
    </div>
  );
}
