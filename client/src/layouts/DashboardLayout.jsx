import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import {
  Building2,
  LayoutDashboard,
  Home,
  DoorOpen,
  Users,
  FileText,
  UserPlus,
  CreditCard,
  Gauge,
  Receipt,
  Clock,
  SlidersHorizontal,
  Wallet,
  Wrench,
  MessageSquareWarning,
  Megaphone,
  ShieldCheck,
  History,
  BadgeCheck,
  Menu,
  X,
  LogOut,
  KeyRound,
  AlertTriangle,
  ShieldAlert,
  Printer,
  User,
  BarChart3,
  Search,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { WorkspaceSearchModal } from '@/components/common/WorkspaceSearchModal';
import { cn, getDefaultRouteForUser, getDocumentUrl } from '@/lib/utils';

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, iconColor: 'text-[#2DD4BF]' },
    ],
  },
  {
    title: 'PORTFOLIO',
    items: [
      { label: 'Buildings', path: '/buildings', icon: Building2, permission: 'building.manage', iconColor: 'text-[#2DD4BF]' },
      { label: 'Units & occupancy', path: '/units', icon: DoorOpen, permission: 'unit.manage', iconColor: 'text-[#2DD4BF]' },
    ],
  },
  {
    title: 'LEASING',
    items: [
      { label: 'Tenants', path: '/tenants', icon: Users, permission: 'tenant.manage', iconColor: 'text-[#38BDF8]' },
      { label: 'Agreements', path: '/agreements', icon: FileText, permission: 'agreement.manage', iconColor: 'text-[#38BDF8]' },
      { label: 'Move-In wizard', path: '/move-in', icon: UserPlus, permission: 'agreement.manage', iconColor: 'text-[#38BDF8]' },
    ],
  },
  {
    title: 'BILLING',
    items: [
      { label: 'Meter readings', path: '/billing/meter-readings', icon: Gauge, permission: 'meter.enter', iconColor: 'text-[#FBBF24]' },
      { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'invoice.manage', iconColor: 'text-[#34D399]' },
      { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'payment.collect', iconColor: 'text-[#34D399]' },
      { label: 'Dues & aging', path: '/billing/dues', icon: Clock, permission: 'invoice.manage', iconColor: 'text-[#FB7185]' },
      { label: 'Bill types', path: '/billing/bill-types', icon: SlidersHorizontal, ownerOnly: true, iconColor: 'text-[#34D399]' },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Maintenance', path: '/operations/maintenance', icon: Wrench, permission: 'maintenance.manage', iconColor: 'text-[#FBBF24]' },
      { label: 'Complaints', path: '/operations/complaints', icon: MessageSquareWarning, permission: 'complaint.manage', iconColor: 'text-[#FB7185]' },
      { label: 'Notices', path: '/operations/notices', icon: Megaphone, permission: 'notice.manage', iconColor: 'text-[#FBBF24]' },
      { label: 'Expenses', path: '/expenses', icon: Wallet, permission: 'expense.manage', iconColor: 'text-[#34D399]' },
    ],
  },
  {
    title: 'INSIGHT',
    items: [
      { label: 'Reports', path: '/reports', icon: BarChart3, permission: 'report.view', iconColor: 'text-[#A78BFA]' },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Staff & roles', path: '/staff', icon: ShieldCheck, ownerOnly: true, iconColor: 'text-[#38BDF8]' },
      { label: 'Activity log', path: '/activity-log', icon: History, ownerOnly: true, iconColor: 'text-[#A78BFA]' },
      { label: 'License & settings', path: '/settings/license', icon: BadgeCheck, ownerOnly: true, iconColor: 'text-[#A78BFA]' },
    ],
  },
];

const PAGE_META = [
  {
    match: (p) => p === '/profile',
    title: 'My Profile',
    subtitle: 'Manage your profile photo, contact details, password and role access scope',
  },
  {
    match: (p) => p === '/dashboard',
    title: 'Dashboard',
    subtitle: 'Occupancy, rent roll, collections, delinquency, leasing and maintenance at a glance',
  },
  {
    match: (p) => p === '/buildings',
    title: 'Buildings & Properties',
    subtitle: 'Portfolio buildings with floors, units, occupancy bars and monthly rent roll',
  },
  {
    match: (p) => p.startsWith('/buildings/'),
    title: 'Building details',
    subtitle: 'Floor inventory, unit distribution, utility configuration and expenses',
  },
  {
    match: (p) => p === '/units',
    title: 'Units & occupancy',
    subtitle: 'Every rentable unit with specs, occupancy status, base rent and active lease',
  },
  {
    match: (p) => p === '/tenants/new',
    title: 'New tenant',
    subtitle: 'Register a new resident profile and verify identity documents',
  },
  {
    match: (p) => p.startsWith('/tenants/'),
    title: 'Tenant profile',
    subtitle: 'Resident KYC verification, lease history, ledger and portal access',
  },
  {
    match: (p) => p === '/tenants',
    title: 'Tenants & KYC',
    subtitle: 'Current residents, portal applicants awaiting NID verification, and former tenants',
  },
  {
    match: (p) => p.startsWith('/agreements/'),
    title: 'Agreement details',
    subtitle: 'Lease terms, deposit ledger, recurring charges and move-out settlement',
  },
  {
    match: (p) => p === '/agreements',
    title: 'Lease agreements',
    subtitle: 'Active, notice-given and archived rental contracts across your portfolio',
  },
  {
    match: (p) => p === '/move-in',
    title: 'Move-In wizard',
    subtitle: 'Atomic lease creation, unit assignment and initial deposit collection',
  },
  {
    match: (p) => p === '/billing/meter-readings',
    title: 'Meter readings',
    subtitle: 'Electricity, water and gas sub-meter entries for monthly utility billing',
  },
  {
    match: (p) => p.startsWith('/billing/invoices/'),
    title: 'Invoice details',
    subtitle: 'Itemized monthly charges, payments applied and printable statement',
  },
  {
    match: (p) => p === '/billing/invoices',
    title: 'Invoices & rent roll',
    subtitle: 'Every active lease with monthly invoices, metered utilities and billing runs',
  },
  {
    match: (p) => p === '/billing/payments',
    title: 'Payments',
    subtitle: 'Every payment received with money receipts, FIFO allocation and void history',
  },
  {
    match: (p) => p === '/billing/dues',
    title: 'Delinquency & late fees',
    subtitle: 'Past-due balances, aging buckets and overdue resident follow-ups',
  },
  {
    match: (p) => p === '/billing/bill-types',
    title: 'Bill types & rates',
    subtitle: 'Configure recurring service charges and metered utility rate schedules',
  },
  {
    match: (p) => p === '/expenses',
    title: 'Property expenses',
    subtitle: 'Operating costs, repairs and auto-linked maintenance spend by building',
  },
  {
    match: (p) => p.startsWith('/operations/complaints'),
    title: 'Resident complaints',
    subtitle: 'Track tenant grievances, escalation priority and resolution status',
  },
  {
    match: (p) => p.startsWith('/operations/notices'),
    title: 'Notices & announcements',
    subtitle: 'Publish building-wide bulletins and pinned resident advisories',
  },
  {
    match: (p) => p.startsWith('/operations'),
    title: 'Maintenance & work orders',
    subtitle: 'Track resident tickets, mechanic assignments and auto-linked repair expenses',
  },
  {
    match: (p) => p === '/reports',
    title: 'Reports',
    subtitle: 'Ready-made financial, collection, occupancy and audit reports with CSV & Print',
  },
  {
    match: (p) => p === '/staff',
    title: 'Staff & roles',
    subtitle: 'Delegate operations to Property Managers with granular RBAC permission codes',
  },
  {
    match: (p) => p === '/activity-log',
    title: 'Activity log',
    subtitle: 'Timestamped audit trail of leasing, billing, voids and administrative actions',
  },
  {
    match: (p) => p === '/settings/license',
    title: 'License & settings',
    subtitle: 'Subscription status, maintenance renewal and workspace configuration',
  },
];

function getPageMeta(pathname) {
  const found = PAGE_META.find((entry) => entry.match(pathname));
  return found || {
    title: 'HomeBase',
    subtitle: 'Apartment Management System',
  };
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTopbarDate(date) {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  const day = date.getDate();
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${weekday}, ${day} ${month} ${year} ${hours}:${mins}`;
}

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission } = useAuth();

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo_url]);

  const showAvatarImg = Boolean(user?.photo_url && !avatarFailed);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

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

  useEffect(() => {
    let cancelled = false;
    async function fetchLicense() {
      if (!user || (user.role !== 'OWNER' && user.role !== 'MANAGER')) return;
      try {
        const res = await api.get('/license/me');
        if (!cancelled && res.data?.license) {
          setLicenseInfo(res.data.license);
        }
      } catch (_) {
        // Ignore silent banner fetch errors
      }
    }
    fetchLicense();
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.role]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleSections = useMemo(() => {
    if (!user) return [];
    const managerPerms = Array.isArray(user.permissions) ? user.permissions : [];
    const hideDashboardForStaff =
      user.role === 'MANAGER' &&
      !managerPerms.includes('report.view') &&
      managerPerms.length > 0;

    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (user.role === 'OWNER') return true;
        if (item.ownerOnly) return false;
        if (item.path === '/dashboard' && hideDashboardForStaff) return false;
        if (item.permission) return hasPermission(item.permission);
        return true;
      }),
    })).filter((section) => section.items.length > 0);
  }, [user, hasPermission]);

  const pageMeta = getPageMeta(location.pathname);
  const roleLabel = useMemo(() => {
    if (user?.role === 'OWNER') return 'Owner · Administrator';
    if (user?.role === 'MANAGER') {
      const perms = Array.isArray(user.permissions) ? user.permissions : [];
      const opsOnly = ['maintenance.manage', 'complaint.manage', 'notice.manage'];
      if (perms.length > 0 && perms.every((p) => opsOnly.includes(p))) {
        return 'Maintenance Staff';
      }
      return 'Property Manager';
    }
    return user?.role || 'Member';
  }, [user]);

  const handleSidebarToggle = () => {
    if (window.innerWidth < 768) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-[#F4F6F8]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-[#122D2D] text-[#E2F1F0] flex flex-col transition-all duration-200 md:static md:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          sidebarCollapsed ? 'md:w-[68px] w-[232px]' : 'w-[232px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[58px] shrink-0 flex items-center justify-between px-3.5 border-b border-[#1D4040]',
            sidebarCollapsed && 'md:justify-center md:px-2'
          )}
        >
          <Link
            to={getDefaultRouteForUser(user)}
            className="flex items-center gap-2.5 min-w-0"
            onClick={() => setSidebarOpen(false)}
          >
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-white leading-tight tracking-[-0.01em] truncate">
                  HomeBase
                </div>
                <div className="text-[10.5px] text-[#C4DFDE] leading-tight truncate">
                  {licenseInfo?.workspace_name || user?.workspace_name || 'Apartment Management System'}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-md text-[#D1E5E4] hover:bg-[#1A3E3E] hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 hb-sidebar-scroll">
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!sidebarCollapsed && (
                <div className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A9C9C7]">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    location.pathname === item.path ||
                    (item.path !== '/dashboard' &&
                      location.pathname.startsWith(item.path));

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors',
                        sidebarCollapsed && 'md:justify-center md:px-0',
                        isActive
                          ? 'bg-[#147A6E] text-white shadow-sm'
                          : 'text-[#E2F1F0] hover:bg-[#1A3E3E] hover:text-white'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-white' : item.iconColor || 'text-[#8CB0B0]'
                        )}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Pinned User Card */}
        <div className="p-2.5 shrink-0">
          <div
            className={cn(
              'rounded-[10px] bg-[#183939] border border-[#244D4D] p-2.5 flex items-center gap-2.5',
              sidebarCollapsed && 'md:justify-center md:p-2'
            )}
          >
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              title="Open My Profile"
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90 transition-opacity"
            >
              {showAvatarImg ? (
                <img
                  src={getDocumentUrl(user.photo_url)}
                  alt={user?.name || 'User'}
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 rounded-full object-cover border border-[#17CF97]/40 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#147A6E] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold text-white truncate leading-tight">
                    {user?.name || 'Workspace User'}
                  </div>
                  <div className="text-[10.5px] text-[#C4DFDE] truncate leading-tight mt-0.5">
                    {roleLabel}
                  </div>
                </div>
              )}
            </Link>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="h-7 w-7 rounded-md border border-[#244D4D] flex items-center justify-center text-[#FB7185] hover:text-white hover:bg-[#1A3E3E] transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky White Topbar */}
        <header className="h-[58px] shrink-0 sticky top-0 z-30 bg-white border-b border-[#E5EAEB] px-4 sm:px-6 flex items-center justify-between gap-4 hb-no-print">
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
              <h1 className="text-[16px] font-bold text-[#0F172A] leading-tight truncate">
                {pageMeta.title}
              </h1>
              <p className="text-[11.5px] text-[#475569] leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Global Quick Search Trigger (Role-Aware Ctrl+K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden md:flex items-center justify-between gap-3 h-9 px-3 w-[230px] lg:w-[290px] xl:w-[340px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white hover:border-[#147A6E] text-[12.5px] text-[#475569] transition-colors shrink-0"
            aria-label="Open quick search"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
              <span className="truncate">
                {roleLabel === 'Maintenance Staff'
                  ? 'Search MNT-, notices, pages…'
                  : 'Search buildings, tenants, INV-, REC-…'}
              </span>
            </span>
            <kbd className="inline-flex items-center rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#334155] shrink-0">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Search (Ctrl+K)"
              aria-label="Search"
              className="md:hidden h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F0FDFA] flex items-center justify-center text-[#147A6E] transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>

            <span className="hidden xl:inline-block text-[12px] font-medium text-[#475569] tabular-nums mr-1">
              {formatTopbarDate(now)}
            </span>

            {/* Existing Notifications Dropdown */}
            <div className="rounded-lg border border-[#E5EAEB] bg-white">
              <NotificationsDropdown iconClassName="text-[#D97706]" />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F0F9FF] flex items-center justify-center text-[#0284C7] transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F0FDFA] flex items-center justify-center text-[#147A6E] overflow-hidden transition-colors"
                >
                  {showAvatarImg ? (
                    <img
                      src={getDocumentUrl(user.photo_url)}
                      alt={user?.name || 'User'}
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
                  <p className="text-sm font-semibold text-[#0F172A]">{user?.name}</p>
                  <p className="text-xs text-[#475569] truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="gap-2 cursor-pointer">
                    <User className="h-4 w-4 text-[#0284C7]" /> My Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-[#D97706]" /> Change Password
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#E11D48] gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* License Expiry / Read-Only Banner */}
        {licenseInfo && licenseInfo.effective_status === 'READ_ONLY' && (
          <div className="bg-[#D63333] text-white px-4 py-2 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0 hb-no-print">
            <div className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Read-Only Mode — Your maintenance license has expired. Renew maintenance to create or edit records.
              </span>
            </div>
            <Button asChild size="sm" variant="secondary" className="h-7 text-xs shrink-0">
              <Link to="/settings/license">Renew Maintenance</Link>
            </Button>
          </div>
        )}

        {licenseInfo &&
          licenseInfo.effective_status !== 'READ_ONLY' &&
          licenseInfo.effective_status !== 'SUSPENDED' &&
          !bannerDismissed &&
          (licenseInfo.effective_status === 'GRACE' ||
            (licenseInfo.days_remaining !== null && licenseInfo.days_remaining <= 10)) && (
            <div className="bg-[#FFFBEB] border-b border-[#FDE68A] text-[#92400E] px-4 py-2 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0 hb-no-print">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span>
                  {licenseInfo.effective_status === 'GRACE'
                    ? 'Grace Period — Your maintenance license has expired. Renew now to avoid Read-Only mode.'
                    : `Maintenance License Expiring Soon — ${Math.max(0, licenseInfo.days_remaining)} day(s) remaining.`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs border-[#F59E0B]/40 hover:bg-[#FEF3C7]"
                >
                  <Link to="/settings/license">Renew Now</Link>
                </Button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="p-1 rounded hover:bg-[#FEF3C7]"
                  aria-label="Dismiss banner"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-6 overflow-y-auto bg-[#F4F6F8]">
          <Outlet />
        </main>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={passwordModalOpen}
        onOpenChange={setPasswordModalOpen}
      />

      {/* Global Role-Aware Quick Search (Ctrl+K) */}
      <WorkspaceSearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        mode="workspace"
      />
    </div>
  );
}
