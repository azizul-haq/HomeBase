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
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { useTheme } from '@/context/ThemeContext';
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
    titleBn: 'ভাড়াটিয়া ড্যাশবোর্ড',
    subtitle: 'Your rent, monthly bills, repairs and building notices',
    subtitleBn: 'আপনার ভাড়া, মাসিক বিল, মেরামত ও ভবনের নোটিশ',
  },
  {
    match: (p) => p === '/portal/lease',
    title: 'My Lease & Meters',
    titleBn: 'চুক্তিপত্র ও মিটার',
    subtitle: 'Rental terms, deposit summary and meter readings',
    subtitleBn: 'ভাড়ার চুক্তি, জামানত ও মিটার রিডিং হিসাব',
  },
  {
    match: (p) => p === '/portal/invoices',
    title: 'Bills & Receipts',
    titleBn: 'বিল ও রশিদ',
    subtitle: 'Monthly bills, online payment and PDF receipts',
    subtitleBn: 'মাসিক বিল দেখুন, পেমেন্ট করুন ও PDF রশিদ ডাউনলোড করুন',
  },
  {
    match: (p) => p === '/portal/service-desk',
    title: 'Service Desk',
    titleBn: 'সার্ভিস ডেস্ক',
    subtitle: 'Request repairs, track progress and send complaints',
    subtitleBn: 'মেরামতের অনুরোধ জানান এবং কাজের অগ্রগতি দেখুন',
  },
  {
    match: (p) => p === '/portal/profile',
    title: 'My Profile',
    titleBn: 'আমার প্রোফাইল',
    subtitle: 'Manage your photo, contact info and password',
    subtitleBn: 'ছবি, যোগাযোগের তথ্য ও পাসওয়ার্ড আপডেট করুন',
  },
  {
    match: (p) => p === '/portal/onboarding',
    title: 'Verification',
    titleBn: 'অ্যাকাউন্ট যাচাই',
    subtitle: 'Complete NID verification to unlock your resident portal',
    subtitleBn: 'পোর্টাল চালু করতে আপনার এনআইডি যাচাই সম্পন্ন করুন',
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
  const { lang, setLang, isBn } = useWorkspaceLang();
  const { isDark, toggleTheme } = useTheme();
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
          title: isBn ? 'যাচাইকরণ' : 'ONBOARDING',
          items: [
            {
              label: isBn ? 'অ্যাকাউন্ট যাচাই' : 'Verification',
              path: '/portal/onboarding',
              icon: ShieldCheck,
            },
          ],
        },
      ];
    }
    return [
      {
        title: isBn ? 'আমার বাসা' : 'MY HOME',
        items: [
          {
            label: isBn ? 'ড্যাশবোর্ড' : 'Dashboard',
            path: '/portal/dashboard',
            icon: Home,
          },
          {
            label: isBn ? 'চুক্তিপত্র ও মিটার' : 'My Lease & Meters',
            path: '/portal/lease',
            icon: FileText,
          },
        ],
      },
      {
        title: isBn ? 'ভাড়া ও বিল' : 'BILLING',
        items: [
          {
            label: isBn ? 'বিল ও রশিদ' : 'Bills & Receipts',
            path: '/portal/invoices',
            icon: Receipt,
            badge: unpaidCount > 0 ? unpaidCount : null,
            badgeTone: 'rose',
          },
        ],
      },
      {
        title: isBn ? 'সাপোর্ট' : 'SUPPORT',
        items: [
          {
            label: isBn ? 'সার্ভিস ডেস্ক' : 'Service Desk',
            path: '/portal/service-desk',
            icon: Wrench,
            badge: openRequestsCount > 0 ? openRequestsCount : null,
            badgeTone: 'amber',
          },
        ],
      },
      {
        title: isBn ? 'অ্যাকাউন্ট' : 'ACCOUNT',
        items: [
          {
            label: isBn ? 'আমার প্রোফাইল' : 'My Profile',
            path: '/portal/profile',
            icon: User,
          },
        ],
      },
    ];
  }, [isVerified, isBn, unpaidCount, openRequestsCount]);

  const mobileTabs = useMemo(() => {
    if (!isVerified) return [];
    return [
      { label: isBn ? 'হোম' : 'Home', path: '/portal/dashboard', icon: Home },
      { label: isBn ? 'চুক্তি' : 'Lease', path: '/portal/lease', icon: FileText },
      {
        label: isBn ? 'বিল' : 'Bills',
        path: '/portal/invoices',
        icon: Receipt,
        count: unpaidCount > 0 ? unpaidCount : 0,
        tone: 'rose',
      },
      {
        label: isBn ? 'সার্ভিস' : 'Service',
        path: '/portal/service-desk',
        icon: Wrench,
        count: openRequestsCount > 0 ? openRequestsCount : 0,
        tone: 'amber',
      },
      { label: isBn ? 'প্রোফাইল' : 'Profile', path: '/portal/profile', icon: User },
    ];
  }, [isVerified, isBn, unpaidCount, openRequestsCount]);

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
    <div
      className={cn(
        'hb-workspace-shell h-screen w-full flex overflow-hidden bg-[#F8FAFC]',
        isBn && "font-['Hind_Siliguri','Inter',sans-serif]"
      )}
    >
      {/* Mobile Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar — Deep HomeBase Forest (#0E2620) */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col shrink-0 bg-[#0E2620] text-slate-300 border-r border-white/[0.08] transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[70px]' : 'lg:w-[244px]',
          mobileDrawerOpen ? 'translate-x-0 w-[256px] shadow-xl' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-[62px] shrink-0 px-4 flex items-center justify-between gap-2 border-b border-white/[0.08]">
          <Link
            to={isVerified ? '/portal/dashboard' : '/portal/onboarding'}
            className={cn(
              'flex items-center gap-2.5 min-w-0 group',
              sidebarCollapsed && 'lg:justify-center lg:w-full'
            )}
          >
            <HomeBaseIcon size={30} />
            <div className={cn('min-w-0', sidebarCollapsed && 'lg:hidden')}>
              <div className="text-[15.5px] font-bold font-display text-white tracking-[-0.02em] leading-tight truncate group-hover:text-teal-300 transition-colors">
                HomeBase
              </div>
              <div className="text-[11px] text-slate-400 leading-tight truncate mt-0.5">
                {workspaceName}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-white/10 hover:text-white"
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
              className="block rounded-xl bg-white/[0.05] border border-white/[0.08] hover:border-teal-400/35 hover:bg-white/[0.08] px-3 py-2.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2DD4BF]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
                  {isBn ? 'বর্তমান ফ্ল্যাট' : 'Active Flat'}
                </span>
                {agreementCode && (
                  <span className="font-mono text-[10.5px] font-semibold text-slate-400">
                    {agreementCode}
                  </span>
                )}
              </div>
              <div className="text-[13.5px] font-bold text-white truncate mt-1">
                {isBn ? `ফ্ল্যাট ${lease.unit_no}` : `Flat ${lease.unit_no}`}
              </div>
              <div className="text-[12px] text-slate-400 truncate">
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
                  'px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500',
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
                      'relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium transition-all duration-150',
                      sidebarCollapsed && 'lg:justify-center lg:px-0',
                      isActive
                        ? 'bg-[#1B493E] text-white font-semibold [&_svg]:text-[#5EEAD4] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#5EEAD4]'
                        : 'text-[#FAFAFA]/80 font-normal [&_svg]:text-slate-400 hover:bg-white/[0.07] hover:text-white hover:[&_svg]:text-[#FAFAFA]'
                    )}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0 transition-colors" />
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
                          'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums',
                          item.badgeTone === 'rose'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30',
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
                title={sidebarCollapsed ? (isBn ? 'ওনার ড্যাশবোর্ড' : 'Owner Dashboard') : undefined}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors',
                  sidebarCollapsed && 'lg:justify-center lg:px-0'
                )}
              >
                <ArrowLeft className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                <span className={cn('truncate', sidebarCollapsed && 'lg:hidden')}>
                  {isBn ? 'ওনার ড্যাশবোর্ড' : 'Owner Dashboard'}
                </span>
              </Link>
            </div>
          )}
        </nav>

        {/* Sidebar Footer User Card */}
        <div className="shrink-0 border-t border-white/[0.08] p-3">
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
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 font-bold flex items-center justify-center text-xs shrink-0">
                  {initials}
                </div>
              )}
              <div className={cn('min-w-0 flex-1', sidebarCollapsed && 'lg:hidden')}>
                <div className="text-[13px] font-semibold text-white truncate leading-tight">
                  {displayName}
                </div>
                <div className="text-[11px] text-slate-400 truncate leading-tight mt-0.5 font-mono">
                  {user?.role === 'OWNER'
                    ? isBn
                      ? 'ওনার প্রিভিউ'
                      : 'Owner Preview'
                    : tenantCode || (isBn ? 'ভাড়াটিয়া' : 'Resident')}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title={isBn ? 'লগআউট' : 'Sign Out'}
              className="h-8 w-8 rounded-lg border border-white/10 bg-white/[0.04] flex items-center justify-center text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 hover:border-rose-400/30 transition-colors shrink-0"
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
        <header className="h-[62px] shrink-0 sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title={isBn ? 'মেনু টগল করুন' : 'Toggle sidebar'}
              className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-[17px] font-bold font-display text-[#0F172A] tracking-[-0.015em] leading-tight truncate">
                {isBn ? pageMeta.titleBn || pageMeta.title : pageMeta.title}
              </h1>
              <p className="text-[12px] text-[#64748B] leading-tight truncate hidden sm:block mt-0.5">
                {isBn ? pageMeta.subtitleBn || pageMeta.subtitle : pageMeta.subtitle}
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
            <span className="hidden xl:inline-block text-[12.5px] font-medium text-[#64748B] tabular-nums mr-1">
              {formatTopbarDate(new Date())}
            </span>

            {/* EN | বাং Language Toggle Pill */}
            <div
              className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'px-2.5 py-1 rounded-lg transition-all',
                  lang === 'en'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={cn(
                  'px-2.5 py-1 rounded-lg transition-all font-["Hind_Siliguri",sans-serif]',
                  lang === 'bn'
                    ? 'bg-white text-[#0F766E] shadow-xs'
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

            {isVerified &&
              totalDue > 0 &&
              location.pathname !== '/portal/invoices' && (
                <Link
                  to={payDeepLink}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold shadow-xs transition-colors whitespace-nowrap"
                >
                  <CreditCard className="h-3.5 w-3.5 text-[#5EEAD4]" />
                  {isBn ? `পরিশোধ ${formatMoney(totalDue)}` : `Pay ${formatMoney(totalDue)}`}
                </Link>
              )}

            {user?.role === 'OWNER' && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex h-9 items-center gap-1.5 text-[12.5px] border-[#CBD5E1] rounded-xl"
              >
                <Link to="/dashboard">
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>{isBn ? 'ওনার ভিউ' : 'Owner View'}</span>
                </Link>
              </Button>
            )}

            <div className="rounded-xl border border-[#E2E8F0] bg-white">
              <NotificationsDropdown iconClassName="text-amber-600" />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title={isBn ? 'অ্যাকাউন্ট ও প্রোফাইল' : 'Account & Profile'}
                  className="h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#0F766E] overflow-hidden transition-colors"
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
              <DropdownMenuContent align="end" className="w-56 rounded-xl border-[#E2E8F0] shadow-lg">
                <DropdownMenuLabel>
                  <p className="text-[13.5px] font-semibold text-[#0F172A]">{displayName}</p>
                  <p className="text-[12px] text-[#64748B] truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isVerified && (
                  <DropdownMenuItem asChild>
                    <Link to="/portal/profile" className="gap-2 cursor-pointer text-[13px] rounded-lg">
                      <User className="h-4 w-4 text-sky-600" />{' '}
                      {isBn ? 'আমার প্রোফাইল' : 'My Profile'}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer text-[13px] rounded-lg"
                >
                  <KeyRound className="h-4 w-4 text-amber-600" />{' '}
                  {isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
                </DropdownMenuItem>
                {user?.role === 'OWNER' && (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="gap-2 cursor-pointer text-[13px] rounded-lg">
                      <LayoutDashboard className="h-4 w-4 text-[#0F766E]" />{' '}
                      {isBn ? 'ওনার ড্যাশবোর্ডে ফিরুন' : 'Return to Owner Dashboard'}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-rose-600 gap-2 cursor-pointer text-[13px] rounded-lg"
                >
                  <LogOut className="h-4 w-4" /> {isBn ? 'লগআউট' : 'Sign Out'}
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

          <DialogFooter className="px-6 py-3.5 border-t border-[#E2E8F0]">
            <Button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="bg-[#123B36] hover:bg-[#194E47] text-white rounded-xl"
            >
              {isBn ? 'বন্ধ করুন' : 'Close'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChangePasswordModal open={passwordModalOpen} onOpenChange={setPasswordModalOpen} />
    </div>
  );
}
