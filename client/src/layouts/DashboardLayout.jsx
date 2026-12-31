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
    <div className="h-screen flex overflow-hidden bg-[#F8FAFC]">
      {/* Mobile / Tablet backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-[2px] lg:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar — Clean White Figma SaaS Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-white text-[#475569] border-r border-[#E2E8F0] flex flex-col transition-all duration-200 lg:static lg:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto',
          sidebarCollapsed ? 'lg:w-[72px] w-[250px]' : 'w-[250px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[64px] shrink-0 flex items-center justify-between px-4 border-b border-[#E2E8F0]',
            sidebarCollapsed && 'lg:justify-center lg:px-2'
          )}
        >
          <Link
            to={getDefaultRouteForUser(user)}
            className="flex items-center gap-3 min-w-0 group"
            onClick={() => setSidebarOpen(false)}
          >
            <HomeBaseIcon size={30} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[16px] font-bold font-display text-[#0F172A] leading-tight tracking-[-0.02em] truncate group-hover:text-[#0F766E] transition-colors">
                  HomeBase
                </div>
                <div className="text-[11.5px] text-[#64748B] leading-tight truncate mt-0.5">
                  {licenseInfo?.workspace_name || user?.workspace_name || 'Property Management'}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Building Scope Switcher */}
        {canUseBuildingScope && buildings.length > 0 && !sidebarCollapsed && (
          <div className="px-3.5 pt-3.5 pb-1 shrink-0">
            <DropdownMenu onOpenChange={(open) => !open && setBuildingSearch('')}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Switch building scope"
                  className="w-full rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-8 w-8 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B] leading-none">
                        Building
                      </div>
                      <div className="text-[13px] font-semibold text-[#0F172A] truncate mt-1 leading-tight">
                        {activeBuilding
                          ? activeBuilding.name
                          : `All Buildings (${buildings.length})`}
                      </div>
                    </div>
                  </div>
                  <ChevronsUpDown className="h-4 w-4 text-[#64748B] shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-0 rounded-xl border-[#E2E8F0] shadow-lg">
                <DropdownMenuLabel className="px-3 py-2 text-[11px] uppercase tracking-wider text-[#64748B]">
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
                      className="w-full h-8 px-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[12.5px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                    />
                  </div>
                )}
                <DropdownMenuSeparator className="my-0 bg-[#E2E8F0]" />
                <div className="max-h-64 overflow-y-auto p-1">
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedBuildingId('ALL');
                      setSidebarOpen(false);
                    }}
                    className="flex items-center justify-between gap-2 cursor-pointer rounded-lg focus:bg-[#F1F5F9] focus:text-[#0F172A]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-[#F1F5F9] text-[#0F766E] flex items-center justify-center shrink-0">
                        <Building2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#0F172A]">
                          All Buildings ({buildings.length})
                        </div>
                        <div className="text-[11px] text-[#64748B]">Combined view</div>
                      </div>
                    </div>
                    {selectedBuildingId === 'ALL' && (
                      <Check className="h-4 w-4 text-[#0F766E] shrink-0" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-[#E2E8F0]" />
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
                          className="flex items-center justify-between gap-2 cursor-pointer rounded-lg focus:bg-[#F1F5F9] focus:text-[#0F172A]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="h-6 w-6 rounded-md bg-[#F1F5F9] text-[#0F766E] flex items-center justify-center shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium text-[#0F172A] truncate">
                                {b.name}
                              </div>
                              <div className="text-[11px] text-[#64748B] truncate">
                                {[areaOrDist, `${unitTotal} flats`].filter(Boolean).join(' · ')}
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
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 hb-sidebar-scroll">
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!sidebarCollapsed && (
                <div className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
                  {section.title}
                </div>
              )}
              <div className="space-y-1">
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
                        'relative flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors duration-150',
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                        isActive
                          ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold [&_svg]:text-[#0F766E] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#0F766E]'
                          : 'text-[#334155] font-medium [&_svg]:text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] hover:[&_svg]:text-[#0F172A]'
                      )}
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0 transition-colors" strokeWidth={isActive ? 2.1 : 1.85} />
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
        <div className="p-3 border-t border-[#E2E8F0] shrink-0">
          <div
            className={cn(
              'rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:items-center lg:gap-2 lg:p-1.5'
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
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-[#E2E8F0] shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#123B36] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-[#0F172A] truncate leading-tight">
                    {user?.name || 'Workspace User'}
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate leading-tight mt-0.5">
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
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky White Topbar */}
        <header className="h-[64px] shrink-0 sticky top-0 z-30 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3 hb-no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-[17px] font-bold font-display text-[#0F172A] tracking-[-0.02em] leading-tight truncate">
                  {pageMeta.title}
                </h1>
                {canUseBuildingScope && activeBuilding && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId('ALL')}
                    title="Clear building filter (return to All Buildings)"
                    className="inline-flex lg:hidden items-center gap-1 rounded-md border border-[#CCFBF1] bg-[#F0FDFA] text-[#0F766E] px-2 py-0.5 text-[11px] font-semibold shrink-0 hover:bg-[#CCFBF1]/60 transition-colors"
                  >
                    <span className="truncate max-w-[110px]">{activeBuilding.name}</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[#64748B] leading-tight truncate hidden sm:block mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search */}
          <TopbarSearch mode="workspace" theme="light" />

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-[#64748B] tabular-nums mr-1">
              {formatTopbarDate(now)}
            </span>

            {/* Notifications Dropdown */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] transition-colors">
              <NotificationsDropdown
                iconClassName="h-4 w-4 text-[#475569]"
                triggerClassName="h-9 w-9 rounded-xl hover:bg-transparent"
              />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title="Account & Profile"
                  className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] overflow-hidden transition-colors"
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
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-[#E2E8F0] shadow-lg">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold text-[#0F172A]">{user?.name}</p>
                  <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="gap-2 cursor-pointer rounded-lg focus:bg-[#F1F5F9] focus:text-[#0F172A]">
                    <User className="h-4 w-4 text-[#0F766E]" /> My Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer rounded-lg focus:bg-[#F1F5F9] focus:text-[#0F172A]"
                >
                  <KeyRound className="h-4 w-4 text-amber-600" /> Change Password
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#E2E8F0]" />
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
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F8FAFC]">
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
