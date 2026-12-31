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
    <div className="h-screen w-full flex overflow-hidden bg-[#F7FAF8]">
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
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col shrink-0 bg-[#123B36] text-white border-r border-[#265E56] transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[236px]',
          mobileDrawerOpen ? 'translate-x-0 w-[252px]' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-[58px] shrink-0 px-3.5 flex items-center justify-between gap-2 border-b border-[#265E56]">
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
            className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-[#D1E5E4] hover:bg-[#1F5850]"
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
              className="block rounded-xl bg-[#184741] border border-[#265E56] hover:border-[#17CF97]/40 px-3 py-2.5 transition-colors"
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
                        ? 'bg-[#3E8E7E] text-white shadow-sm'
                        : 'text-[#E2F1F0] hover:bg-[#1F5850] hover:text-white'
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
            <div className="pt-2 border-t border-[#265E56]">
              <Link
                to="/dashboard"
                title={sidebarCollapsed ? 'Owner Dashboard' : undefined}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-medium text-[#D1E5E4] hover:bg-[#1F5850] hover:text-white transition-colors',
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
        <div className="shrink-0 border-t border-[#265E56] p-3">
          <div
            className={cn(
              'flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:gap-2'
            )}
          >
            <Link
              to={isVerified ? '/portal/profile' : '/portal/onboarding'}
              className={cn(
                'flex items-center gap-2.5 min-w-0 flex-1 rounded-lg p-1 hover:bg-[#1F5850] transition-colors',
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
                <div className="h-8 w-8 rounded-full bg-[#3E8E7E] text-white font-bold flex items-center justify-center text-xs shrink-0">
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
              className="h-8 w-8 rounded-lg border border-[#265E56] flex items-center justify-center text-[#FB7185] hover:text-white hover:bg-[#1F5850] transition-colors shrink-0"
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

          {/* Inline Topbar Search + Anchored Dropdown */}
          {isVerified && (
            <TopbarSearch
              mode="tenant"
              theme="light"
              tenantData={tenantSearchData}
            />
          )}

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-[#475569] tabular-nums mr-1">
              {formatTopbarDate(new Date())}
            </span>

            {isVerified &&
              totalDue > 0 &&
              location.pathname !== '/portal/invoices' && (
                <Link
                  to={payDeepLink}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#3E8E7E] hover:bg-[#2F7466] text-white text-[12px] font-semibold transition-colors whitespace-nowrap"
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
        <main className="flex-1 overflow-y-auto bg-[#F7FAF8] p-4 sm:p-5 lg:p-6 pb-20 md:pb-6">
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
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#3E8E7E]" />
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

      {/* Notice Reader Modal (for notices clicked inside Topbar Search dropdown) */}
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
              className="bg-[#3E8E7E] hover:bg-[#2F7466] text-white rounded-lg"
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
