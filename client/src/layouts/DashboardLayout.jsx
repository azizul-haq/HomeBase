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
  ChevronsUpDown,
  Check,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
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
import { TopbarSearch } from '@/components/common/TopbarSearch';
import { cn, getDefaultRouteForUser, getDocumentUrl } from '@/lib/utils';

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'PROPERTIES',
    items: [
      { label: 'Buildings', path: '/buildings', icon: Building2, permission: 'building.manage' },
      { label: 'Flats & Units', path: '/units', icon: DoorOpen, permission: 'unit.manage' },
    ],
  },
  {
    title: 'TENANTS',
    items: [
      { label: 'Tenants', path: '/tenants', icon: Users, permission: 'tenant.manage' },
      { label: 'Agreements', path: '/agreements', icon: FileText, permission: 'agreement.manage' },
      { label: 'New Move-In', path: '/move-in', icon: UserPlus, permission: 'agreement.manage' },
    ],
  },
  {
    title: 'BILLING',
    items: [
      { label: 'Meter Readings', path: '/billing/meter-readings', icon: Gauge, permission: 'meter.enter' },
      { label: 'Monthly Bills', path: '/billing/invoices', icon: Receipt, permission: 'invoice.manage' },
      { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'payment.collect' },
      { label: 'Due List', path: '/billing/dues', icon: Clock, permission: 'invoice.manage' },
      { label: 'Bill Types', path: '/billing/bill-types', icon: SlidersHorizontal, ownerOnly: true },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Repairs', path: '/operations/maintenance', icon: Wrench, permission: 'maintenance.manage' },
      { label: 'Complaints', path: '/operations/complaints', icon: MessageSquareWarning, permission: 'complaint.manage' },
      { label: 'Notices', path: '/operations/notices', icon: Megaphone, permission: 'notice.manage' },
      { label: 'Expenses', path: '/expenses', icon: Wallet, permission: 'expense.manage' },
    ],
  },
  {
    title: 'REPORTS',
    items: [
      { label: 'Reports', path: '/reports', icon: BarChart3, permission: 'report.view' },
    ],
  },
  {
    title: 'ADMIN',
    items: [
      { label: 'Staff & Access', path: '/staff', icon: ShieldCheck, ownerOnly: true },
      { label: 'Activity Log', path: '/activity-log', icon: History, ownerOnly: true },
      { label: 'Plan & Billing', path: '/settings/license', icon: BadgeCheck, ownerOnly: true },
    ],
  },
];

const PAGE_META = [
  {
    match: (p) => p === '/profile',
    title: 'My Profile',
    subtitle: 'Photo, contact details, and password.',
  },
  {
    match: (p) => p === '/dashboard',
    title: 'Dashboard',
    subtitle: 'Rent collection, occupancy, and pending tasks.',
  },
  {
    match: (p) => p === '/buildings',
    title: 'Buildings',
    subtitle: 'Your buildings, floors, and total flats.',
  },
  {
    match: (p) => p.startsWith('/buildings/'),
    title: 'Building Details',
    subtitle: 'Floors, flats, tenants, and utility setup.',
  },
  {
    match: (p) => p === '/units',
    title: 'Flats & Units',
    subtitle: 'Flat status, room details, and monthly rent.',
  },
  {
    match: (p) => p === '/tenants/new',
    title: 'Add Tenant',
    subtitle: 'Save resident details and NID verification.',
  },
  {
    match: (p) => p.startsWith('/tenants/'),
    title: 'Tenant Details',
    subtitle: 'NID status, lease history, bills, and portal access.',
  },
  {
    match: (p) => p === '/tenants',
    title: 'Tenants',
    subtitle: 'Current residents, applicants, and past tenants.',
  },
  {
    match: (p) => p.startsWith('/agreements/'),
    title: 'Agreement Details',
    subtitle: 'Lease terms, security deposit, and move-out settlement.',
  },
  {
    match: (p) => p === '/agreements',
    title: 'Agreements',
    subtitle: 'Active, notice-given, and closed rental agreements.',
  },
  {
    match: (p) => p === '/move-in',
    title: 'New Move-In',
    subtitle: 'Assign a flat, set lease dates, and record deposit.',
  },
  {
    match: (p) => p === '/billing/meter-readings',
    title: 'Meter Readings',
    subtitle: 'Monthly electricity, gas, and water sub-meter entries.',
  },
  {
    match: (p) => p.startsWith('/billing/invoices/'),
    title: 'Bill Details',
    subtitle: 'Monthly charges, payments received, and printable copy.',
  },
  {
    match: (p) => p === '/billing/invoices',
    title: 'Monthly Bills',
    subtitle: 'Generate and review rent and utility bills.',
  },
  {
    match: (p) => p === '/billing/payments',
    title: 'Payments',
    subtitle: 'Rent payments received and money receipts.',
  },
  {
    match: (p) => p === '/billing/dues',
    title: 'Due List',
    subtitle: 'Unpaid balances, overdue bills, and follow-ups.',
  },
  {
    match: (p) => p === '/billing/bill-types',
    title: 'Bill Types',
    subtitle: 'Service charges and utility rates per month.',
  },
  {
    match: (p) => p === '/expenses',
    title: 'Expenses',
    subtitle: 'Repairs, bills, and day-to-day building costs.',
  },
  {
    match: (p) => p.startsWith('/operations/complaints'),
    title: 'Complaints',
    subtitle: 'Tenant complaints, replies, and resolution status.',
  },
  {
    match: (p) => p.startsWith('/operations/notices'),
    title: 'Notices',
    subtitle: 'Building announcements for your residents.',
  },
  {
    match: (p) => p.startsWith('/operations'),
    title: 'Repairs & Maintenance',
    subtitle: 'Work orders, technicians, and repair costs.',
  },
  {
    match: (p) => p === '/reports',
    title: 'Reports',
    subtitle: 'Rent collection, dues, occupancy, and expense reports.',
  },
  {
    match: (p) => p === '/staff',
    title: 'Staff & Access',
    subtitle: 'Managers, caretakers, and what each person can access.',
  },
  {
    match: (p) => p === '/activity-log' || p === '/activity-logs',
    title: 'Activity Log',
    subtitle: 'History of bills, payments, edits, and deletions.',
  },
  {
    match: (p) => p === '/settings/license',
    title: 'Plan & Billing',
    subtitle: 'Subscription status, renewals, and workspace join code.',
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
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = date.getDate();
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${weekday}, ${day} ${month} · ${hours}:${mins}`;
}

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [buildingSearch, setBuildingSearch] = useState('');
  const [now, setNow] = useState(() => new Date());

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission } = useAuth();
  const {
    buildings,
    selectedBuildingId,
    setSelectedBuildingId,
    activeBuilding,
    canUseBuildingScope,
  } = useBuildingScope();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo_url]);

  const showAvatarImg = Boolean(user?.photo_url && !avatarFailed);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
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
    if (window.innerWidth < 1024) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-[#F6F8F7]">
      {/* Mobile / Tablet backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0C2522]/55 backdrop-blur-[2px] lg:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-[#123B36] text-[#C8DFD6] border-r border-white/10 flex flex-col transition-all duration-200 lg:static lg:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto',
          sidebarCollapsed ? 'lg:w-[68px] w-[232px]' : 'w-[232px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[56px] shrink-0 flex items-center justify-between px-4 border-b border-white/10',
            sidebarCollapsed && 'lg:justify-center lg:px-2'
          )}
        >
          <Link
            to={getDefaultRouteForUser(user)}
            className="flex items-center gap-2.5 min-w-0 group"
            onClick={() => setSidebarOpen(false)}
          >
            <HomeBaseIcon size={28} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[15px] font-bold font-display text-white leading-tight tracking-[-0.02em] truncate group-hover:text-[#E4EEEA] transition-colors">
                  HomeBase
                </div>
                <div className="text-[10.5px] text-[#A9CDB8]/90 leading-tight truncate mt-0.5">
                  {licenseInfo?.workspace_name || user?.workspace_name || 'Property Management'}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#C8DFD6] hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Building Scope Switcher */}
        {canUseBuildingScope && buildings.length > 0 && !sidebarCollapsed && (
          <div className="px-3 pt-3 pb-1 shrink-0">
            <DropdownMenu onOpenChange={(open) => !open && setBuildingSearch('')}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Switch building scope"
                  className="w-full rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="h-4 w-4 text-[#A9CDB8] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-medium uppercase tracking-[0.07em] text-[#8BB5A7] leading-none">
                        Building
                      </div>
                      <div className="text-[12.5px] font-medium text-white truncate mt-1 leading-tight">
                        {activeBuilding
                          ? activeBuilding.name
                          : `All Buildings (${buildings.length})`}
                      </div>
                    </div>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 text-[#A9CDB8]/80 shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-0 rounded-xl border-[#DCE5E1] shadow-[0_14px_32px_-8px_rgba(18,59,54,0.18)]">
                <DropdownMenuLabel className="px-3 py-2 text-[11px] uppercase tracking-wider text-[#55706C]">
                  Switch building
                </DropdownMenuLabel>
                {buildings.length > 5 && (
                  <div className="px-2.5 pb-2">
                    <input
                      type="text"
                      value={buildingSearch}
                      onChange={(e) => setBuildingSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Filter buildings..."
                      className="w-full h-8 px-2.5 rounded-lg border border-[#C7D9D1] bg-[#F5F7F6] text-[12px] text-[#0C2522] placeholder:text-[#55706C]/70 focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E]"
                    />
                  </div>
                )}
                <DropdownMenuSeparator className="my-0 bg-[#E4EEEA]" />
                <div className="max-h-64 overflow-y-auto p-1">
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedBuildingId('ALL');
                      setSidebarOpen(false);
                    }}
                    className="flex items-center justify-between gap-2 cursor-pointer rounded-lg focus:bg-[#E4EEEA] focus:text-[#123B36]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-[#E4EEEA] text-[#123B36] flex items-center justify-center shrink-0">
                        <Building2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[#0C2522]">
                          All Buildings ({buildings.length})
                        </div>
                        <div className="text-[11px] text-[#55706C]">Combined view</div>
                      </div>
                    </div>
                    {selectedBuildingId === 'ALL' && (
                      <Check className="h-4 w-4 text-[#3E8E7E] shrink-0" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-[#E4EEEA]" />
                  {buildings
                    .filter((b) => {
                      const q = buildingSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        String(b.name || '').toLowerCase().includes(q) ||
                        String(b.district || b.city || '').toLowerCase().includes(q)
                      );
                    })
                    .map((b) => {
                      const isSelected = String(selectedBuildingId) === String(b.id);
                      const areaOrDist = b.district || b.city || '';
                      const unitTotal = b.total_units ?? b.unit_count ?? 0;
                      return (
                        <DropdownMenuItem
                          key={b.id}
                          onClick={() => {
                            setSelectedBuildingId(String(b.id));
                            setSidebarOpen(false);
                          }}
                          className="flex items-center justify-between gap-2 cursor-pointer rounded-lg focus:bg-[#E4EEEA] focus:text-[#123B36]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="h-6 w-6 rounded-md bg-[#F2F7F5] text-[#123B36] flex items-center justify-center shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium text-[#0C2522] truncate">
                                {b.name}
                              </div>
                              <div className="text-[11px] text-[#55706C] truncate">
                                {[areaOrDist, `${unitTotal} flats`].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-[#3E8E7E] shrink-0" />
                          )}
                        </DropdownMenuItem>
                      );
                    })}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-4 hb-sidebar-scroll">
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!sidebarCollapsed && (
                <div className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#8BB5A7]/85">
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
                        'relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors duration-150',
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                        isActive
                          ? 'bg-white/[0.13] text-white font-medium [&_svg]:text-[#E4EEEA] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-full before:bg-[#A9CDB8]'
                          : 'text-[#C8DFD6] font-normal [&_svg]:text-[#8BB5A7] hover:bg-white/[0.07] hover:text-white hover:[&_svg]:text-[#E4EEEA]'
                      )}
                    >
                      <Icon className="h-[15px] w-[15px] shrink-0 transition-colors" />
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
        <div className="p-2.5 border-t border-white/10 shrink-0">
          <div
            className={cn(
              'rounded-lg bg-white/[0.05] border border-white/10 p-2 flex items-center gap-2',
              sidebarCollapsed && 'lg:flex-col lg:items-center lg:gap-2 lg:p-1.5'
            )}
          >
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              title="Open My Profile"
              className={cn(
                'flex items-center gap-2 min-w-0 hover:opacity-90 transition-opacity',
                !sidebarCollapsed && 'flex-1'
              )}
            >
              {showAvatarImg ? (
                <img
                  src={getDocumentUrl(user.photo_url)}
                  alt={user?.name || 'User'}
                  onError={() => setAvatarFailed(true)}
                  className="h-7 w-7 rounded-full object-cover ring-1 ring-white/25 shrink-0"
                />
              ) : (
                <div className="h-7 w-7 rounded-full bg-white/15 text-[#E4EEEA] text-[10.5px] font-semibold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium text-white truncate leading-tight">
                    {user?.name || 'Workspace User'}
                  </div>
                  <div className="text-[10.5px] text-[#A9CDB8] truncate leading-tight mt-0.5">
                    {roleLabel}
                  </div>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="h-7 w-7 rounded-md flex items-center justify-center text-[#A9CDB8] hover:text-white hover:bg-rose-500/25 transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky White Topbar */}
        <header className="h-[56px] shrink-0 sticky top-0 z-30 bg-white border-b border-[#DCE5E1] px-4 sm:px-6 flex items-center justify-between gap-3 hb-no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-8 w-8 rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F5F7F6] flex items-center justify-center text-[#123B36] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-[15.5px] font-semibold font-display text-[#0C2522] tracking-[-0.015em] leading-tight truncate">
                  {pageMeta.title}
                </h1>
                {canUseBuildingScope && activeBuilding && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId('ALL')}
                    title="Clear building filter (return to All Buildings)"
                    className="inline-flex lg:hidden items-center gap-1 rounded-md border border-[#A9CDB8] bg-[#E4EEEA] text-[#123B36] px-2 py-0.5 text-[11px] font-medium shrink-0 hover:bg-[#A9CDB8]/45 transition-colors"
                  >
                    <span className="truncate max-w-[110px]">{activeBuilding.name}</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#55706C] leading-tight truncate hidden sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search */}
          <TopbarSearch mode="workspace" theme="light" />

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden xl:inline-block text-[11.5px] font-medium text-[#55706C] tabular-nums mr-1.5">
              {formatTopbarDate(now)}
            </span>

            {/* Notifications Dropdown */}
            <div className="rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F5F7F6] transition-colors">
              <NotificationsDropdown
                iconClassName="h-4 w-4 text-[#425B57]"
                triggerClassName="h-8 w-8 rounded-lg hover:bg-transparent"
              />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="h-8 w-8 rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F5F7F6] flex items-center justify-center text-[#425B57] hover:text-[#123B36] transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-8 w-8 rounded-lg border border-[#DCE5E1] bg-white hover:bg-[#F5F7F6] flex items-center justify-center text-[#123B36] overflow-hidden transition-colors"
                >
                  {showAvatarImg ? (
                    <img
                      src={getDocumentUrl(user.photo_url)}
                      alt={user?.name || 'User'}
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-[#DCE5E1] shadow-[0_14px_32px_-8px_rgba(18,59,54,0.18)]">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold text-[#0C2522]">{user?.name}</p>
                  <p className="text-xs text-[#55706C] truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#E4EEEA]" />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="gap-2 cursor-pointer rounded-lg focus:bg-[#E4EEEA] focus:text-[#123B36]">
                    <User className="h-4 w-4 text-[#3E8E7E]" /> My Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer rounded-lg focus:bg-[#E4EEEA] focus:text-[#123B36]"
                >
                  <KeyRound className="h-4 w-4 text-amber-600" /> Change Password
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#E4EEEA]" />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-rose-600 gap-2 cursor-pointer rounded-lg focus:bg-rose-50 focus:text-rose-700"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* License Expiry / Read-Only Banner */}
        {licenseInfo && licenseInfo.effective_status === 'READ_ONLY' && (
          <div className="bg-rose-600 text-white px-4 py-2 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0 hb-no-print">
            <div className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Read-Only Mode — Your maintenance license has expired. Renew maintenance to create or edit records.
              </span>
            </div>
            {user?.role === 'OWNER' ? (
              <Button asChild size="sm" variant="secondary" className="h-7 text-xs shrink-0">
                <Link to="/settings/license">Renew Maintenance</Link>
              </Button>
            ) : (
              <span className="text-[11px] font-medium text-white/90 shrink-0">
                Contact your workspace owner to renew.
              </span>
            )}
          </div>
        )}

        {licenseInfo &&
          licenseInfo.effective_status !== 'READ_ONLY' &&
          licenseInfo.effective_status !== 'SUSPENDED' &&
          !bannerDismissed &&
          (licenseInfo.effective_status === 'GRACE' ||
            (licenseInfo.days_remaining !== null && licenseInfo.days_remaining <= 10)) && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0 hb-no-print">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {licenseInfo.effective_status === 'GRACE'
                    ? 'Grace Period — Your maintenance license has expired. Renew now to avoid Read-Only mode.'
                    : `Maintenance License Expiring Soon — ${Math.max(0, licenseInfo.days_remaining)} day(s) remaining.`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {user?.role === 'OWNER' && (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-amber-300 bg-white hover:bg-amber-100"
                  >
                    <Link to="/settings/license">Renew Now</Link>
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="p-1 rounded hover:bg-amber-100"
                  aria-label="Dismiss banner"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F6F8F7]">
          <div className="max-w-[1440px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={passwordModalOpen}
        onOpenChange={setPasswordModalOpen}
      />
    </div>
  );
}
