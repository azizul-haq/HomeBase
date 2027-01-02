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
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { useTheme } from '@/context/ThemeContext';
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
    titleBn: 'সারসংক্ষেপ',
    items: [
      { label: 'Dashboard', labelBn: 'ড্যাশবোর্ড', path: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'PROPERTIES',
    titleBn: 'ভবন ও ভাড়াটিয়া',
    items: [
      { label: 'Buildings', labelBn: 'ভবনসমূহ', path: '/buildings', icon: Building2, permission: 'building.manage' },
      { label: 'Flats', labelBn: 'ফ্ল্যাটসমূহ', path: '/units', icon: DoorOpen, permission: 'unit.manage' },
      { label: 'Tenants', labelBn: 'ভাড়াটিয়া', path: '/tenants', icon: Users, permission: 'tenant.manage' },
      {
        label: 'Agreements',
        labelBn: 'ভাড়া চুক্তি',
        path: '/agreements',
        matchPrefixes: ['/agreements', '/move-in'],
        icon: FileText,
        permission: 'agreement.manage',
      },
    ],
  },
  {
    title: 'BILLING & ACCOUNTS',
    titleBn: 'ভাড়া ও হিসাব',
    items: [
      {
        label: 'Rent & Bills',
        labelBn: 'ভাড়া ও বিল',
        path: '/billing/invoices',
        matchPrefixes: ['/billing/invoices', '/billing/dues', '/billing/meter-readings', '/billing/bill-types'],
        icon: Receipt,
        anyPermissions: ['invoice.manage', 'meter.enter', 'report.view'],
      },
      { label: 'Payments', labelBn: 'ভাড়া আদায়', path: '/billing/payments', icon: CreditCard, permission: 'payment.collect' },
      { label: 'Expenses', labelBn: 'ভবনের খরচ', path: '/expenses', icon: Wallet, permission: 'expense.manage' },
    ],
  },
  {
    title: 'DESK & ADMIN',
    titleBn: 'মেরামত ও পরিচালনা',
    items: [
      {
        label: 'Maintenance & Desk',
        labelBn: 'মেরামত ও নোটিশ',
        path: '/operations/maintenance',
        matchPrefixes: ['/operations'],
        icon: Wrench,
        anyPermissions: ['maintenance.manage', 'complaint.manage', 'notice.manage'],
      },
      { label: 'Reports', labelBn: 'রিপোর্ট', path: '/reports', icon: BarChart3, permission: 'report.view' },
      { label: 'Staff & Access', labelBn: 'স্টাফ ও অ্যাক্সেস', path: '/staff', icon: ShieldCheck, ownerOnly: true },
      {
        label: 'Activity Log',
        labelBn: 'কার্যক্রম লগ',
        path: '/activity-log',
        matchPrefixes: ['/activity-log', '/activity-logs'],
        icon: History,
        ownerOnly: true,
      },
      { label: 'Plan & Billing', labelBn: 'প্ল্যান ও লাইসেন্স', path: '/settings/license', icon: BadgeCheck, ownerOnly: true },
    ],
  },
];

const PAGE_META = [
  {
    match: (p) => p === '/profile',
    title: 'My Profile',
    titleBn: 'আমার প্রোফাইল',
    subtitle: 'Photo, contact details, and password.',
    subtitleBn: 'ছবি, যোগাযোগের তথ্য এবং পাসওয়ার্ড।',
  },
  {
    match: (p) => p === '/dashboard',
    title: 'Dashboard',
    titleBn: 'ড্যাশবোর্ড',
    subtitle: 'Rent collection, occupancy, and pending tasks.',
    subtitleBn: 'ভাড়া আদায়, ফ্ল্যাটের অবস্থা ও জরুরি কাজ এক নজরে।',
  },
  {
    match: (p) => p === '/buildings',
    title: 'Buildings',
    titleBn: 'ভবনসমূহ',
    subtitle: 'Your buildings, floors, and total flats.',
    subtitleBn: 'আপনার ভবন, ফ্লোর এবং মোট ফ্ল্যাটের তালিকা।',
  },
  {
    match: (p) => p.startsWith('/buildings/'),
    title: 'Building Details',
    titleBn: 'ভবনের বিস্তারিত',
    subtitle: 'Floors, flats, tenants, and utility setup.',
    subtitleBn: 'ফ্লোর, ফ্ল্যাট, ভাড়াটিয়া ও ইউটিলিটি তথ্য।',
  },
  {
    match: (p) => p === '/units',
    title: 'Flats',
    titleBn: 'ফ্ল্যাটসমূহ',
    subtitle: 'Flat status, room details, and monthly rent.',
    subtitleBn: 'ফ্ল্যাটের অবস্থা, রুমের বিবরণ ও মাসিক ভাড়া।',
  },
  {
    match: (p) => p === '/tenants/new',
    title: 'Add Tenant',
    titleBn: 'নতুন ভাড়াটিয়া',
    subtitle: 'Save resident details and NID verification.',
    subtitleBn: 'ভাড়াটিয়ার তথ্য ও NID যাচাই সংরক্ষণ করুন।',
  },
  {
    match: (p) => p.startsWith('/tenants/'),
    title: 'Tenant Details',
    titleBn: 'ভাড়াটিয়ার বিবরণ',
    subtitle: 'NID status, lease history, bills, and portal access.',
    subtitleBn: 'NID স্ট্যাটাস, চুক্তি, বিল ও পোর্টাল অ্যাক্সেস।',
  },
  {
    match: (p) => p === '/tenants',
    title: 'Tenants',
    titleBn: 'ভাড়াটিয়া তালিকা',
    subtitle: 'Current residents, applicants, and past tenants.',
    subtitleBn: 'বর্তমান, আবেদনকারী ও পূর্ববর্তী ভাড়াটিয়া।',
  },
  {
    match: (p) => p.startsWith('/agreements/'),
    title: 'Agreement Details',
    titleBn: 'ভাড়া চুক্তির বিবরণ',
    subtitle: 'Lease terms, security deposit, and move-out settlement.',
    subtitleBn: 'চুক্তির শর্ত, জামানত ও বাসা ছাড়ার হিসাব।',
  },
  {
    match: (p) => p === '/agreements',
    title: 'Agreements',
    titleBn: 'ভাড়া চুক্তিসমূহ',
    subtitle: 'Active, notice-given, and closed rental agreements.',
    subtitleBn: 'চলমান, নোটিশপ্রাপ্ত ও সমাপ্ত ভাড়া চুক্তি।',
  },
  {
    match: (p) => p === '/move-in',
    title: 'New Move-In',
    titleBn: 'নতুন ফ্ল্যাট হ্যান্ডওভার',
    subtitle: 'Assign a flat, set lease dates, and record deposit.',
    subtitleBn: 'ফ্ল্যাট বরাদ্দ, চুক্তির তারিখ ও জামানত নির্ধারণ।',
  },
  {
    match: (p) => p === '/billing/meter-readings',
    title: 'Meter Readings',
    titleBn: 'মিটার রিডিং',
    subtitle: 'Monthly electricity, gas, and water sub-meter entries.',
    subtitleBn: 'প্রতি মাসের বিদ্যুৎ, গ্যাস ও পানির মিটার এন্ট্রি।',
  },
  {
    match: (p) => p.startsWith('/billing/invoices/'),
    title: 'Bill Details',
    titleBn: 'বিলের বিস্তারিত',
    subtitle: 'Monthly charges, payments received, and printable copy.',
    subtitleBn: 'মাসিক চার্জ, জমার হিসাব ও প্রিন্ট কপি।',
  },
  {
    match: (p) => p === '/billing/invoices',
    title: 'Monthly Bills',
    titleBn: 'মাসিক বিল',
    subtitle: 'Generate and review rent and utility bills.',
    subtitleBn: 'মাসিক ভাড়া ও ইউটিলিটি বিল তৈরি ও যাচাই।',
  },
  {
    match: (p) => p === '/billing/payments',
    title: 'Payments',
    titleBn: 'ভাড়া আদায় ও রসিদ',
    subtitle: 'Rent payments received and money receipts.',
    subtitleBn: 'ভাড়া গ্রহণ ও ডিজিটাল মানি রসিদ।',
  },
  {
    match: (p) => p === '/billing/dues',
    title: 'Due List',
    titleBn: 'বকেয়া তালিকা',
    subtitle: 'Unpaid balances, overdue bills, and follow-ups.',
    subtitleBn: 'অপরিশোধিত বিল ও বকেয়া আদায়ের তালিকা।',
  },
  {
    match: (p) => p === '/billing/bill-types',
    title: 'Bill Types',
    titleBn: 'বিলের ধরন ও রেট',
    subtitle: 'Service charges and utility rates per month.',
    subtitleBn: 'সার্ভিস চার্জ ও মাসিক ইউটিলিটি রেট।',
  },
  {
    match: (p) => p === '/expenses',
    title: 'Expenses',
    titleBn: 'ভবনের খরচ',
    subtitle: 'Repairs, bills, and day-to-day building costs.',
    subtitleBn: 'মেরামত, বিল ও দৈনন্দিন ভবন পরিচালনার খরচ।',
  },
  {
    match: (p) => p.startsWith('/operations/complaints'),
    title: 'Complaints',
    titleBn: 'অভিযোগসমূহ',
    subtitle: 'Tenant complaints, replies, and resolution status.',
    subtitleBn: 'ভাড়াটিয়াদের অভিযোগ ও সমাধানের অবস্থা।',
  },
  {
    match: (p) => p.startsWith('/operations/notices'),
    title: 'Notices',
    titleBn: 'নোটিশ বোর্ড',
    subtitle: 'Building announcements for your residents.',
    subtitleBn: 'ভবনের সবার জন্য জরুরি ঘোষণা।',
  },
  {
    match: (p) => p.startsWith('/operations'),
    title: 'Maintenance & Desk',
    titleBn: 'মেরামত ও নোটিশ',
    subtitle: 'Repairs, technicians, complaints, and notices.',
    subtitleBn: 'মেরামত, মিস্ত্রি, অভিযোগ ও নোটিশ বোর্ড।',
  },
  {
    match: (p) => p === '/reports',
    title: 'Reports',
    titleBn: 'রিপোর্ট',
    subtitle: 'Rent collection, dues, occupancy, and expense reports.',
    subtitleBn: 'ভাড়া আদায়, বকেয়া, ফ্ল্যাট ও খরচের রিপোর্ট।',
  },
  {
    match: (p) => p === '/staff',
    title: 'Staff & Access',
    titleBn: 'স্টাফ ও অ্যাক্সেস',
    subtitle: 'Managers, caretakers, and what each person can access.',
    subtitleBn: 'ম্যানেজার, কেয়ারটেকার ও তাদের অনুমতি নিয়ন্ত্রণ।',
  },
  {
    match: (p) => p === '/activity-log' || p === '/activity-logs',
    title: 'Activity Log',
    titleBn: 'কার্যক্রম লগ',
    subtitle: 'History of bills, payments, edits, and deletions.',
    subtitleBn: 'বিল, পেমেন্ট, পরিবর্তন ও ডিলিটের ইতিহাস।',
  },
  {
    match: (p) => p === '/settings/license',
    title: 'Plan & Billing',
    titleBn: 'প্ল্যান ও লাইসেন্স',
    subtitle: 'Subscription status, renewals, and workspace join code.',
    subtitleBn: 'সাবস্ক্রিপশন, নবায়ন ও জয়েন কোড।',
  },
];

function getPageMeta(pathname) {
  const found = PAGE_META.find((entry) => entry.match(pathname));
  return found || {
    title: 'HomeBase',
    titleBn: 'HomeBase',
    subtitle: 'Apartment Management System',
    subtitleBn: 'অ্যাপার্টমেন্ট ম্যানেজমেন্ট সিস্টেম',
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
  const { lang, setLang, isBn } = useWorkspaceLang();
  const { isDark, toggleTheme } = useTheme();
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
        if (Array.isArray(item.anyPermissions) && item.anyPermissions.length > 0) {
          return item.anyPermissions.some((p) => hasPermission(p));
        }
        if (item.permission) return hasPermission(item.permission);
        return true;
      }),
    })).filter((section) => section.items.length > 0);
  }, [user, hasPermission]);

  const pageMeta = getPageMeta(location.pathname);
  const roleLabel = useMemo(() => {
    if (user?.role === 'OWNER') return isBn ? 'বাড়িওয়ালা · অ্যাডমিন' : 'Owner · Administrator';
    if (user?.role === 'MANAGER') {
      const perms = Array.isArray(user.permissions) ? user.permissions : [];
      const opsOnly = ['maintenance.manage', 'complaint.manage', 'notice.manage'];
      if (perms.length > 0 && perms.every((p) => opsOnly.includes(p))) {
        return isBn ? 'মেইনটেন্যান্স স্টাফ' : 'Maintenance Staff';
      }
      return isBn ? 'প্রপার্টি ম্যানেজার' : 'Property Manager';
    }
    return user?.role || (isBn ? 'সদস্য' : 'Member');
  }, [user, isBn]);

  const handleSidebarToggle = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <div
      className={cn(
        'hb-workspace-shell h-screen flex overflow-hidden bg-[#F8FAFC]',
        isBn && "font-['Hind_Siliguri','Inter',sans-serif]"
      )}
    >
      {/* Mobile / Tablet backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-[2px] lg:hidden hb-no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar — Deep HomeBase Forest (#0E2620) */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-[#0E2620] text-slate-300 border-r border-white/[0.08] flex flex-col transition-all duration-200 lg:static lg:translate-x-0 h-full shrink-0 hb-no-print',
          sidebarOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto',
          sidebarCollapsed ? 'lg:w-[72px] w-[250px]' : 'w-[250px]'
        )}
      >
        {/* Top Brand Block */}
        <div
          className={cn(
            'h-[64px] shrink-0 flex items-center justify-between px-4 border-b border-white/[0.08]',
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
                <div className="text-[16px] font-bold font-display text-white leading-tight tracking-[-0.02em] truncate group-hover:text-teal-300 transition-colors">
                  HomeBase
                </div>
                <div className="text-[11.5px] text-slate-400 leading-tight truncate mt-0.5">
                  {licenseInfo?.workspace_name || user?.workspace_name || 'Property Management'}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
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
                  className="w-full rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-8 w-8 rounded-lg bg-teal-500/15 border border-teal-400/25 text-[#2DD4BF] flex items-center justify-center shrink-0">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400 leading-none">
                        {isBn ? 'ভবন' : 'Building'}
                      </div>
                      <div className="text-[13px] font-semibold text-white truncate mt-1 leading-tight">
                        {activeBuilding
                          ? activeBuilding.name
                          : isBn
                            ? `সব ভবন (${buildings.length})`
                            : `All Buildings (${buildings.length})`}
                      </div>
                    </div>
                  </div>
                  <ChevronsUpDown className="h-4 w-4 text-slate-400 shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-0 rounded-xl border-[#E2E8F0] shadow-lg">
                <DropdownMenuLabel className="px-3 py-2 text-[11px] uppercase tracking-wider text-[#64748B]">
                  {isBn ? 'ভবন নির্বাচন করুন' : 'Switch building'}
                </DropdownMenuLabel>
                {buildings.length > 5 && (
                  <div className="px-2.5 pb-2">
                    <input
                      type="text"
                      value={buildingSearch}
                      onChange={(e) => setBuildingSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder={isBn ? 'ভবন খুঁজুন...' : 'Filter buildings...'}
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
                          {isBn ? `সব ভবন (${buildings.length})` : `All Buildings (${buildings.length})`}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          {isBn ? 'সব ভবনের একত্রিত হিসাব' : 'Combined view'}
                        </div>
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
                                {[areaOrDist, `${unitTotal} ${isBn ? 'ফ্ল্যাট' : 'flats'}`].filter(Boolean).join(' · ')}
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
                <div className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  {isBn ? section.titleBn || section.title : section.title}
                </div>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = Array.isArray(item.matchPrefixes)
                    ? item.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix))
                    : location.pathname === item.path ||
                      (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
                  const labelText = isBn ? item.labelBn || item.label : item.label;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      title={sidebarCollapsed ? labelText : undefined}
                      className={cn(
                        'relative flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors duration-150',
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                        isActive
                          ? 'bg-[#1B493E] text-white font-semibold [&_svg]:text-[#5EEAD4] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#5EEAD4]'
                          : 'text-[#FAFAFA]/80 font-normal [&_svg]:text-slate-400 hover:bg-white/[0.07] hover:text-white hover:[&_svg]:text-[#FAFAFA]'
                      )}
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0 transition-colors" strokeWidth={isActive ? 2.1 : 1.85} />
                      {!sidebarCollapsed && (
                        <span className="truncate">{labelText}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Pinned User Card */}
        <div className="p-3 border-t border-white/[0.08] shrink-0">
          <div
            className={cn(
              'rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 flex items-center gap-2.5',
              sidebarCollapsed && 'lg:flex-col lg:items-center lg:gap-2 lg:p-1.5'
            )}
          >
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              title={isBn ? 'আমার প্রোফাইল' : 'Open My Profile'}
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
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-white truncate leading-tight">
                    {user?.name || 'Workspace User'}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate leading-tight mt-0.5">
                    {roleLabel}
                  </div>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={isBn ? 'সাইন আউট' : 'Sign Out'}
              aria-label={isBn ? 'সাইন আউট' : 'Sign Out'}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors shrink-0"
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
              title={isBn ? 'মেনু ছোট/বড় করুন' : 'Toggle sidebar'}
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-[17px] font-bold font-display text-[#0F172A] tracking-[-0.02em] leading-tight truncate">
                  {isBn ? pageMeta.titleBn || pageMeta.title : pageMeta.title}
                </h1>
                {canUseBuildingScope && activeBuilding && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuildingId('ALL')}
                    title={isBn ? 'ভবন ফিল্টার সরান' : 'Clear building filter (return to All Buildings)'}
                    className="inline-flex lg:hidden items-center gap-1 rounded-md border border-[#CCFBF1] bg-[#F0FDFA] text-[#0F766E] px-2 py-0.5 text-[11px] font-semibold shrink-0 hover:bg-[#CCFBF1]/60 transition-colors"
                  >
                    <span className="truncate max-w-[110px]">{activeBuilding.name}</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[#64748B] leading-tight truncate hidden sm:block mt-0.5">
                {isBn ? pageMeta.subtitleBn || pageMeta.subtitle : pageMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Inline Topbar Search */}
          <TopbarSearch mode="workspace" theme="light" />

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-block text-[12px] font-medium text-[#64748B] tabular-nums mr-1">
              {formatTopbarDate(now)}
            </span>

            {/* EN | বাং Language Toggle Pill */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center h-9 p-0.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'h-full px-2.5 rounded-[10px] transition-all',
                  lang === 'en'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={cn(
                  'h-full px-2.5 rounded-[10px] transition-all',
                  lang === 'bn'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )}
              >
                বাং
              </button>
            </div>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={
                isDark
                  ? isBn
                    ? 'লাইট মোড চালু করুন'
                    : 'Switch to Light Mode'
                  : isBn
                    ? 'ডার্ক মোড চালু করুন'
                    : 'Switch to Dark Mode'
              }
              aria-label="Toggle dark mode"
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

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
              title={isBn ? 'প্রিন্ট করুন' : 'Print current view'}
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* Profile Trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title={isBn ? 'অ্যাকাউন্ট ও প্রোফাইল' : 'Account & Profile'}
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
                    <User className="h-4 w-4 text-[#0F766E]" /> {isBn ? 'আমার প্রোফাইল' : 'My Profile'}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer rounded-lg focus:bg-[#F1F5F9] focus:text-[#0F172A]"
                >
                  <KeyRound className="h-4 w-4 text-amber-600" /> {isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-rose-600 gap-2 cursor-pointer rounded-lg focus:bg-rose-50 focus:text-rose-700"
                >
                  <LogOut className="h-4 w-4" /> {isBn ? 'সাইন আউট' : 'Sign Out'}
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
