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
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, iconColor: 'text-[#2DD4BF]' },
    ],
  },
  {
    title: 'PORTFOLIO',
    items: [
      { label: 'Buildings', path: '/buildings', icon: Building2, permission: 'building.manage', iconColor: 'text-[#2DD4BF]' },
      { label: 'Units & Occupancy', path: '/units', icon: DoorOpen, permission: 'unit.manage', iconColor: 'text-[#2DD4BF]' },
    ],
  },
  {
    title: 'LEASING',
    items: [
      { label: 'Tenants', path: '/tenants', icon: Users, permission: 'tenant.manage', iconColor: 'text-[#38BDF8]' },
      { label: 'Agreements', path: '/agreements', icon: FileText, permission: 'agreement.manage', iconColor: 'text-[#38BDF8]' },
      { label: 'Move-In Wizard', path: '/move-in', icon: UserPlus, permission: 'agreement.manage', iconColor: 'text-[#38BDF8]' },
    ],
  },
  {
    title: 'BILLING',
    items: [
      { label: 'Meter Readings', path: '/billing/meter-readings', icon: Gauge, permission: 'meter.enter', iconColor: 'text-[#FBBF24]' },
      { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'invoice.manage', iconColor: 'text-[#34D399]' },
      { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'payment.collect', iconColor: 'text-[#34D399]' },
      { label: 'Dues & Aging', path: '/billing/dues', icon: Clock, permission: 'invoice.manage', iconColor: 'text-[#FB7185]' },
      { label: 'Bill Types', path: '/billing/bill-types', icon: SlidersHorizontal, ownerOnly: true, iconColor: 'text-[#34D399]' },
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
      { label: 'Staff & Roles', path: '/staff', icon: ShieldCheck, ownerOnly: true, iconColor: 'text-[#38BDF8]' },
      { label: 'Activity Log', path: '/activity-log', icon: History, ownerOnly: true, iconColor: 'text-[#A78BFA]' },
      { label: 'License & Settings', path: '/settings/license', icon: BadgeCheck, ownerOnly: true, iconColor: 'text-[#A78BFA]' },
    ],
  },
];

const PAGE_META = [
  {
    match: (p) => p === '/profile',
    title: 'My Profile',
    subtitle: 'Manage your photo, contact details, password, and access.',
  },
  {
    match: (p) => p === '/dashboard',
    title: 'Dashboard',
    subtitle: 'Overview of your buildings, rent collections, and residents.',
  },
  {
    match: (p) => p === '/buildings',
    title: 'Buildings & Properties',
    subtitle: 'Manage portfolio buildings, floors, and units.',
  },
  {
    match: (p) => p.startsWith('/buildings/'),
    title: 'Building Details',
    subtitle: 'Floors, unit distribution, utilities, and expenses.',
  },
  {
    match: (p) => p === '/units',
    title: 'Units & Occupancy',
    subtitle: 'Track unit specs, occupancy status, and base rent.',
  },
  {
    match: (p) => p === '/tenants/new',
    title: 'New Tenant',
    subtitle: 'Register a resident profile and verify identity documents.',
  },
  {
    match: (p) => p.startsWith('/tenants/'),
    title: 'Tenant Profile',
    subtitle: 'KYC verification, lease history, ledger, and portal access.',
  },
  {
    match: (p) => p === '/tenants',
    title: 'Tenants & KYC',
    subtitle: 'Manage current residents, applicants, and former tenants.',
  },
  {
    match: (p) => p.startsWith('/agreements/'),
    title: 'Agreement Details',
    subtitle: 'Lease terms, deposit ledger, and move-out settlement.',
  },
  {
    match: (p) => p === '/agreements',
    title: 'Lease Agreements',
    subtitle: 'Active, notice-given, and archived rental contracts.',
  },
  {
    match: (p) => p === '/move-in',
    title: 'Move-In Wizard',
    subtitle: 'Create a lease, assign a unit, and record initial deposit.',
  },
  {
    match: (p) => p === '/billing/meter-readings',
    title: 'Meter Readings',
    subtitle: 'Record monthly electricity, water, and gas sub-meter readings.',
  },
  {
    match: (p) => p.startsWith('/billing/invoices/'),
    title: 'Invoice Details',
    subtitle: 'Itemized monthly charges, payments applied, and PDF statement.',
  },
  {
    match: (p) => p === '/billing/invoices',
    title: 'Invoices & Rent Roll',
    subtitle: 'Monthly invoices, utility charges, and rent billing runs.',
  },
  {
    match: (p) => p === '/billing/payments',
    title: 'Payments',
    subtitle: 'Collected payments, money receipts, and void history.',
  },
  {
    match: (p) => p === '/billing/dues',
    title: 'Dues & Aging',
    subtitle: 'Past-due balances, aging buckets, and overdue follow-ups.',
  },
  {
    match: (p) => p === '/billing/bill-types',
    title: 'Bill Types & Rates',
    subtitle: 'Configure recurring service charges and utility rates.',
  },
  {
    match: (p) => p === '/expenses',
    title: 'Property Expenses',
    subtitle: 'Operating costs, repairs, and maintenance expenses by building.',
  },
  {
    match: (p) => p.startsWith('/operations/complaints'),
    title: 'Resident Complaints',
    subtitle: 'Track tenant grievances, priority, and resolution status.',
  },
  {
    match: (p) => p.startsWith('/operations/notices'),
    title: 'Notices & Announcements',
    subtitle: 'Publish building-wide bulletins and resident advisories.',
  },
  {
    match: (p) => p.startsWith('/operations'),
    title: 'Maintenance & Work Orders',
    subtitle: 'Track repair tickets, mechanics, and linked expenses.',
  },
  {
    match: (p) => p === '/reports',
    title: 'Reports',
    subtitle: 'Financial, collection, occupancy, and audit reports.',
  },
  {
    match: (p) => p === '/staff',
    title: 'Staff & Roles',
    subtitle: 'Manage property managers, maintenance staff, and permissions.',
  },
  {
    match: (p) => p === '/activity-log' || p === '/activity-logs',
    title: 'Activity Log',
    subtitle: 'Audit trail of leasing, billing, deletions, and voids.',
  },
  {
    match: (p) => p === '/settings/license',
    title: 'License & Settings',
    subtitle: 'Subscription status, maintenance renewals, and workspace branding.',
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
    <div className="h-screen flex overflow-hidden bg-[#F7F8FA]">
      {/* Mobile / Tablet backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-[#0E2620] text-[#B8CFC7] flex flex-col transition-all duration-200 lg:static lg:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto',
          sidebarCollapsed ? 'lg:w-[68px] w-[232px]' : 'w-[232px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[58px] shrink-0 flex items-center justify-between px-3.5 border-b border-white/10',
            sidebarCollapsed && 'lg:justify-center lg:px-2'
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
            className="lg:hidden p-1.5 rounded-md text-[#D1E5E4] hover:bg-[#163830] hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Building Scope Switcher */}
        {canUseBuildingScope && buildings.length > 0 && !sidebarCollapsed && (
          <div className="px-2.5 pt-3 pb-1 shrink-0">
            <DropdownMenu onOpenChange={(open) => !open && setBuildingSearch('')}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Switch building scope"
                  className="w-full rounded-[10px] bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-6 w-6 rounded-md bg-white/10 border border-white/15 text-[#D1E5E4] flex items-center justify-center shrink-0">
                      <Building2 className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A9C9C7] leading-none">
                        Building Scope
                      </div>
                      <div className="text-[12px] font-semibold text-white truncate mt-0.5 leading-tight">
                        {activeBuilding
                          ? activeBuilding.name
                          : `All Buildings (${buildings.length})`}
                      </div>
                    </div>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 text-[#A9C9C7] shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 p-0">
                <DropdownMenuLabel className="px-3 py-2 text-[11px] uppercase tracking-wider text-slate-500">
                  Building Scope
                </DropdownMenuLabel>
                {buildings.length > 5 && (
                  <div className="px-2.5 pb-2">
                    <input
                      type="text"
                      value={buildingSearch}
                      onChange={(e) => setBuildingSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Filter buildings..."
                      className="w-full h-8 px-2.5 rounded-md border border-slate-200 bg-slate-50 text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0E2620]"
                    />
                  </div>
                )}
                <DropdownMenuSeparator className="my-0" />
                <div className="max-h-64 overflow-y-auto p-1">
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedBuildingId('ALL');
                      setSidebarOpen(false);
                    }}
                    className="flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0">
                        <Building2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[#0F172A]">
                          All Buildings ({buildings.length})
                        </div>
                        <div className="text-[11px] text-slate-500">Full portfolio view</div>
                      </div>
                    </div>
                    {selectedBuildingId === 'ALL' && (
                      <Check className="h-4 w-4 text-[#0F766E] shrink-0" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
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
                          className="flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                                {b.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {[areaOrDist, `${unitTotal} units`].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-[#0F766E] shrink-0" />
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
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                        isActive
                          ? 'bg-[#D9F99D] text-[#0E2620] font-semibold shadow-sm'
                          : 'text-[#B8CFC7] hover:bg-[#163830] hover:text-white'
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
              'rounded-[10px] bg-white/5 border border-white/10 p-2.5 flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:items-center lg:gap-2 lg:p-2'
            )}
          >
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              title="Open My Profile"
              className={cn(
                'flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity',
                !sidebarCollapsed && 'flex-1'
              )}
            >
              {showAvatarImg ? (
                <img
                  src={getDocumentUrl(user.photo_url)}
                  alt={user?.name || 'User'}
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 rounded-full object-cover border border-[#17CF97]/40 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#0E2620] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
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
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="h-7 w-7 rounded-md border border-white/10 flex items-center justify-center text-[#FB7185] hover:text-white hover:bg-[#1A3E3E] transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky White Topbar */}
        <header className="h-[58px] shrink-0 sticky top-0 z-30 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between gap-4 hb-no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-8 w-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFB] flex items-center justify-center text-[#334155] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-[16px] font-bold text-[#0F172A] leading-tight truncate">
                  {pageMeta.title}
                </h1>
                {canUseBuildingScope && activeBuilding && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId('ALL')}
                    title="Clear building filter (return to All Buildings)"
                    className="inline-flex lg:hidden items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F3F4F6] text-[#0F172A] px-2 py-0.5 text-[11px] font-medium shrink-0 hover:bg-slate-200/70"
                  >
                    <span className="truncate max-w-[110px]">{activeBuilding.name}</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
              <p className="text-[11.5px] text-[#475569] leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search + Anchored Dropdown */}
          <TopbarSearch mode="workspace" theme="light" />

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-[#475569] tabular-nums mr-1">
              {formatTopbarDate(now)}
            </span>

            {/* Existing Notifications Dropdown */}
            <div className="rounded-lg border border-[#E5E7EB] bg-white">
              <NotificationsDropdown iconClassName="text-[#D97706]" />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F0F9FF] flex items-center justify-center text-[#0284C7] transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] flex items-center justify-center text-[#0F766E] overflow-hidden transition-colors"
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
                {user?.role === 'OWNER' && (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-[#F59E0B]/40 hover:bg-[#FEF3C7]"
                  >
                    <Link to="/settings/license">Renew Now</Link>
                  </Button>
                )}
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
    </div>
  );
}
