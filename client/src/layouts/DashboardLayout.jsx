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
    <div className="h-screen flex overflow-hidden bg-[#F7FAF8]">
      {/* Mobile / Tablet backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0C2522]/60 backdrop-blur-[2px] lg:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Executive Forest Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-[#123B36] text-[#C8DFD6] border-r border-[#A9CDB8]/15 flex flex-col transition-all duration-200 lg:static lg:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto',
          sidebarCollapsed ? 'lg:w-[70px] w-[248px]' : 'w-[248px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[64px] shrink-0 flex items-center justify-between px-4 border-b border-[#A9CDB8]/15',
            sidebarCollapsed && 'lg:justify-center lg:px-2'
          )}
        >
          <Link
            to={getDefaultRouteForUser(user)}
            className="flex items-center gap-2.5 min-w-0 group"
            onClick={() => setSidebarOpen(false)}
          >
            <HomeBaseIcon size={30} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[15.5px] font-bold font-display text-white leading-tight tracking-[-0.02em] truncate group-hover:text-[#E4EEEA] transition-colors">
                  HomeBase
                </div>
                <div className="text-[10.5px] text-[#A9CDB8] leading-tight truncate mt-0.5">
                  {licenseInfo?.workspace_name || user?.workspace_name || 'Property Management'}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#C8DFD6] hover:bg-[#194D47] hover:text-white transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Building Scope Switcher */}
        {canUseBuildingScope && buildings.length > 0 && !sidebarCollapsed && (
          <div className="px-3 pt-3.5 pb-1 shrink-0">
            <DropdownMenu onOpenChange={(open) => !open && setBuildingSearch('')}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Switch building scope"
                  className="w-full rounded-xl bg-white/[0.06] hover:bg-[#194D47] border border-[#A9CDB8]/22 px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-7 w-7 rounded-lg bg-[#3E8E7E]/25 border border-[#A9CDB8]/30 text-[#E4EEEA] flex items-center justify-center shrink-0">
                      <Building2 className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#8BB5A7] leading-none">
                        Building Scope
                      </div>
                      <div className="text-[12.5px] font-semibold text-white truncate mt-1 leading-tight">
                        {activeBuilding
                          ? activeBuilding.name
                          : `All Buildings (${buildings.length})`}
                      </div>
                    </div>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 text-[#A9CDB8] shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 p-0 rounded-xl border-[#D8E5DF] shadow-[0_14px_32px_-8px_rgba(18,59,54,0.2)]">
                <DropdownMenuLabel className="px-3 py-2 text-[11px] uppercase tracking-wider text-[#55706C]">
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
                      className="w-full h-8 px-2.5 rounded-lg border border-[#C7D9D1] bg-[#F7FAF8] text-[12px] text-[#0C2522] placeholder:text-[#55706C]/70 focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E]"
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
                      <span className="h-6 w-6 rounded-md bg-[#E4EEEA] text-[#123B36] border border-[#A9CDB8]/70 flex items-center justify-center shrink-0">
                        <Building2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[#0C2522]">
                          All Buildings ({buildings.length})
                        </div>
                        <div className="text-[11px] text-[#55706C]">Full portfolio view</div>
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
                            <span className="h-6 w-6 rounded-md bg-[#F2F7F5] text-[#123B36] border border-[#D8E5DF] flex items-center justify-center shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-[#0C2522] truncate">
                                {b.name}
                              </div>
                              <div className="text-[11px] text-[#55706C] truncate">
                                {[areaOrDist, `${unitTotal} units`].filter(Boolean).join(' · ')}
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
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 hb-sidebar-scroll">
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!sidebarCollapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8BB5A7]">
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
                        'relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-150',
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                        isActive
                          ? 'bg-[#3E8E7E] text-white border border-[#A9CDB8]/35 [&_svg]:text-white font-semibold shadow-sm'
                          : 'text-[#C8DFD6] border border-transparent [&_svg]:text-[#8BB5A7] hover:bg-[#194D47] hover:text-white hover:[&_svg]:text-[#E4EEEA]'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 transition-colors" />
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
        <div className="p-3 border-t border-[#A9CDB8]/15 shrink-0">
          <div
            className={cn(
              'rounded-xl bg-white/[0.06] border border-[#A9CDB8]/22 p-2.5 flex items-center gap-2.5',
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
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-[#A9CDB8]/50 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#3E8E7E]/30 border border-[#A9CDB8]/40 text-[#E4EEEA] text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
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
              className="h-8 w-8 rounded-lg border border-[#A9CDB8]/20 flex items-center justify-center text-rose-300 hover:text-white hover:bg-rose-500/25 hover:border-rose-400/40 transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky Translucent White Topbar */}
        <header className="h-[64px] shrink-0 sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#D8E5DF] px-4 sm:px-6 flex items-center justify-between gap-4 hb-no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-9 w-9 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#F2F7F5] hover:border-[#A9CDB8] flex items-center justify-center text-[#123B36] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-[16px] font-bold font-display text-[#0C2522] tracking-[-0.015em] leading-tight truncate">
                  {pageMeta.title}
                </h1>
                {canUseBuildingScope && activeBuilding && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId('ALL')}
                    title="Clear building filter (return to All Buildings)"
                    className="inline-flex lg:hidden items-center gap-1 rounded-lg border border-[#A9CDB8] bg-[#E4EEEA] text-[#123B36] px-2 py-0.5 text-[11px] font-semibold shrink-0 hover:bg-[#A9CDB8]/45 transition-colors"
                  >
                    <span className="truncate max-w-[110px]">{activeBuilding.name}</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
              <p className="text-[11.5px] text-[#55706C] leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search + Anchored Dropdown */}
          <TopbarSearch mode="workspace" theme="light" />

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-[#55706C] tabular-nums mr-1">
              {formatTopbarDate(now)}
            </span>

            {/* Notifications Dropdown */}
            <div className="rounded-xl border border-[#D8E5DF] bg-white hover:border-[#A9CDB8] shadow-[0_1px_2px_rgba(18,59,54,0.02)] transition-colors">
              <NotificationsDropdown iconClassName="text-amber-600" />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="h-9 w-9 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#F2F7F5] hover:border-[#A9CDB8] flex items-center justify-center text-[#425B57] hover:text-[#123B36] shadow-[0_1px_2px_rgba(18,59,54,0.02)] transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#F2F7F5] hover:border-[#A9CDB8] flex items-center justify-center text-[#123B36] overflow-hidden shadow-[0_1px_2px_rgba(18,59,54,0.02)] transition-colors"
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
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-[#D8E5DF] shadow-[0_14px_32px_-8px_rgba(18,59,54,0.2)]">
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
        <main className="flex-1 p-5 sm:p-6 overflow-y-auto bg-[#F7FAF8]">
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
