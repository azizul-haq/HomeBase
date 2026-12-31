import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { TopbarSearch } from '@/components/common/TopbarSearch';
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
  formatDate,
  formatEntityId,
  formatMoney,
  getDocumentUrl,
} from '@/lib/utils';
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

export default function TenantLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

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
  const [selectedNotice, setSelectedNotice] = useState(null);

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
      // Non-blocking: sidebar badges & residence pill degrade cleanly
    }
  }, [isVerified, user?.role]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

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

  const tenantSearchData = useMemo(
    () => ({
      portalSummary,
      onOpenNotice: (notice) => setSelectedNotice(notice),
    }),
    [portalSummary]
  );

  const outletContext = useMemo(
    () => ({
      refreshPortalSummary: loadSummary,
      portalSummary,
    }),
    [loadSummary, portalSummary]
  );

  // Early redirect placed strictly AFTER all React hooks (Rules of Hooks)
  if (user?.role === 'TENANT' && !isVerified && location.pathname !== '/portal/onboarding') {
    return <Navigate to="/portal/onboarding" replace />;
  }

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

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#F8FAFC]">
      {/* Mobile Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#061410]/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Dark Executive Persistent Sidebar */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col shrink-0 bg-[#081A15] text-white border-r border-white/[0.07] transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[70px]' : 'lg:w-[240px]',
          mobileDrawerOpen ? 'translate-x-0 w-[252px]' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-[62px] shrink-0 px-4 flex items-center justify-between gap-2 border-b border-white/[0.08]">
          <Link
            to={isVerified ? '/portal/dashboard' : '/portal/onboarding'}
            className={cn(
              'flex items-center gap-2.5 min-w-0',
              sidebarCollapsed && 'lg:justify-center lg:w-full'
            )}
          >
            <HomeBaseIcon size={30} />
            <div className={cn('min-w-0', sidebarCollapsed && 'lg:hidden')}>
              <div className="text-[15px] font-bold font-display text-white tracking-[-0.02em] leading-tight truncate">
                HomeBase
              </div>
              <div className="text-[10.5px] text-[#8FB4A8] leading-tight truncate mt-0.5">
                {workspaceName}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-[#B7D0C7] hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pinned Residence Context Pill */}
        {lease && (
          <div className={cn('px-3 pt-3.5', sidebarCollapsed && 'lg:hidden')}>
            <Link
              to="/portal/lease"
              className="block rounded-xl bg-white/[0.05] border border-white/[0.09] hover:border-[#17CF97]/40 px-3 py-2.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[#17CF97]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#17CF97]" />
                  Active Flat
                </span>
                {agreementCode && (
                  <span className="font-mono text-[10px] font-semibold text-[#8FB4A8]">
                    {agreementCode}
                  </span>
                )}
              </div>
              <div className="text-[13px] font-bold text-white truncate mt-1">
                Flat {lease.unit_no}
              </div>
              <div className="text-[11px] text-[#8FB4A8] truncate">
                {lease.building_name}
              </div>
            </Link>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 hb-sidebar-scroll">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div
                className={cn(
                  'px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B9387]',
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
                      'relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-150',
                      sidebarCollapsed && 'lg:justify-center lg:px-0',
                      isActive
                        ? 'bg-[#17CF97]/15 text-white border border-[#17CF97]/25 [&_svg]:text-[#17CF97] font-semibold'
                        : 'text-[#B2CCC3] border border-transparent [&_svg]:text-[#7A9E93] hover:bg-white/[0.06] hover:text-white hover:[&_svg]:text-[#CBE0D9]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 transition-colors" />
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
                            : 'bg-amber-400 text-slate-900',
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
            <div className="pt-2 border-t border-white/[0.08]">
              <Link
                to="/dashboard"
                title={sidebarCollapsed ? 'Owner Dashboard' : undefined}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-[#CBE0D9] hover:bg-white/[0.06] hover:text-white transition-colors',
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
        <div className="shrink-0 border-t border-white/[0.07] p-3">
          <div
            className={cn(
              'rounded-xl bg-white/[0.04] border border-white/[0.08] p-2 flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:gap-2'
            )}
          >
            <Link
              to={isVerified ? '/portal/profile' : '/portal/onboarding'}
              className={cn(
                'flex items-center gap-2.5 min-w-0 flex-1 rounded-lg p-0.5 hover:opacity-90 transition-opacity',
                sidebarCollapsed && 'lg:flex-none lg:justify-center'
              )}
              title={displayName}
            >
              {showAvatarImg ? (
                <img
                  src={getDocumentUrl(avatarUrl)}
                  alt={displayName}
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-[#17CF97]/40 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#17CF97]/20 border border-[#17CF97]/35 text-[#6EE7B7] font-bold flex items-center justify-center text-xs shrink-0">
                  {initials}
                </div>
              )}
              <div className={cn('min-w-0 flex-1', sidebarCollapsed && 'lg:hidden')}>
                <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                  {displayName}
                </div>
                <div className="text-[10.5px] text-[#8FB4A8] truncate leading-tight mt-0.5 font-mono">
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
              className="h-8 w-8 rounded-lg border border-white/10 flex items-center justify-center text-rose-400 hover:text-white hover:bg-rose-500/20 hover:border-rose-400/30 transition-colors shrink-0"
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Fluid Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky Translucent White Topbar */}
        <header className="h-[62px] shrink-0 sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <h1 className="text-[15.5px] sm:text-[16px] font-bold font-display text-slate-900 tracking-[-0.015em] leading-tight truncate">
                {pageMeta.title}
              </h1>
              <p className="text-[11.5px] text-slate-500 leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search + Anchored Dropdown */}
          {isVerified && (
            <TopbarSearch
              mode="tenant"
              theme="light"
              tenantData={tenantSearchData}
            />
          )}

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-slate-500 tabular-nums mr-1">
              {formatTopbarDate(new Date())}
            </span>

            {isVerified &&
              totalDue > 0 &&
              location.pathname !== '/portal/invoices' && (
                <Link
                  to={payDeepLink}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white text-[12px] font-semibold shadow-sm transition-colors whitespace-nowrap"
                >
                  <CreditCard className="h-3.5 w-3.5 text-[#17CF97]" />
                  Pay {formatMoney(totalDue)}
                </Link>
              )}

            {user?.role === 'OWNER' && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex h-9 items-center gap-1.5 text-xs"
              >
                <Link to="/dashboard">
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>Owner View</span>
                </Link>
              </Button>
            )}

            <div className="rounded-xl border border-slate-200 bg-white">
              <NotificationsDropdown iconClassName="text-amber-600" />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-[#0F766E] overflow-hidden transition-colors"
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
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-slate-200 shadow-lg">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isVerified && (
                  <DropdownMenuItem asChild>
                    <Link to="/portal/profile" className="gap-2 cursor-pointer text-xs rounded-lg">
                      <User className="h-4 w-4 text-sky-600" /> My Profile
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer text-xs rounded-lg"
                >
                  <KeyRound className="h-4 w-4 text-amber-600" /> Change Password
                </DropdownMenuItem>
                {user?.role === 'OWNER' && (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="gap-2 cursor-pointer text-xs rounded-lg">
                      <LayoutDashboard className="h-4 w-4 text-[#0F766E]" /> Return to Owner Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-rose-600 gap-2 cursor-pointer text-xs rounded-lg"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Full-Width Fluid Main Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-5 lg:p-6 pb-20 md:pb-6">
          <div className="w-full max-w-[1600px] mx-auto">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>

      {/* Thumb-Friendly Mobile Bottom Navigation Bar */}
      {isVerified && mobileTabs.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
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
                  isActive ? 'text-[#0F766E]' : 'text-slate-500'
                )}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#0F766E]" />
                )}
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {tab.count > 0 && (
                    <span
                      className={cn(
                        'absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center',
                        tab.tone === 'rose'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-900'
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

      {/* Notice Reader Modal (for notices clicked inside Topbar Search dropdown) */}
      <Dialog
        open={Boolean(selectedNotice)}
        onOpenChange={(open) => !open && setSelectedNotice(null)}
      >
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl border-slate-200">
          <DialogHeader className="px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap pr-6">
              {selectedNotice && (
                <span className="inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0F766E]">
                  {formatEntityId('notice', selectedNotice.id)}
                </span>
              )}
              {selectedNotice?.is_pinned && <StatusBadge status="ACTIVE" label="Pinned" />}
            </div>
            <DialogTitle className="text-[16px] font-bold font-display text-slate-900 mt-1">
              {selectedNotice?.title}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-slate-500">
              {selectedNotice?.building_name || 'All Buildings'} · Published{' '}
              {formatDate(selectedNotice?.publish_on)}
              {selectedNotice?.expires_on ? ` · Expires ${formatDate(selectedNotice.expires_on)}` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            <p className="whitespace-pre-line text-[13px] text-slate-700 leading-relaxed">
              {selectedNotice?.body}
            </p>
          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-slate-100">
            <Button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="bg-[#0B221C] hover:bg-[#13382E] text-white rounded-xl"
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
