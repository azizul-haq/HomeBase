import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Button } from '@/components/ui/button';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { getDocumentUrl } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function TenantLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo_url]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isVerified = user?.role === 'OWNER' || user?.tenant_status === 'ACTIVE';

  if (user?.role === 'TENANT' && !isVerified && location.pathname !== '/portal/onboarding') {
    return <Navigate to="/portal/onboarding" replace />;
  }

  const navLinks = isVerified
    ? [
        { label: 'Dashboard', path: '/portal/dashboard', icon: Home, iconColor: 'text-[#2DD4BF]' },
        { label: 'My Lease', path: '/portal/lease', icon: FileText, iconColor: 'text-[#38BDF8]' },
        { label: 'Bills & Receipts', path: '/portal/invoices', icon: Receipt, iconColor: 'text-[#34D399]' },
        { label: 'Service Desk', path: '/portal/service-desk', icon: Wrench, iconColor: 'text-[#FBBF24]' },
        { label: 'Profile', path: '/portal/profile', icon: User, iconColor: 'text-[#38BDF8]' },
      ]
    : [
        { label: 'Onboarding & Verification', path: '/portal/onboarding', icon: ShieldCheck, iconColor: 'text-[#2DD4BF]' },
      ];

  const showAvatarImg = Boolean(user?.photo_url && !avatarFailed);
  const initials = String(user?.name || 'T')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#F4F6F8]">
      {/* Top Dark Teal Header */}
      <header className="h-[58px] shrink-0 flex items-center justify-between px-4 sm:px-6 border-b border-[#234949] bg-[#122D2D] text-white z-30">
        <div className="flex items-center gap-6">
          <Link
            to={isVerified ? '/portal/dashboard' : '/portal/onboarding'}
            className="flex items-center gap-2.5"
          >
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-[14px] font-bold text-white leading-tight">HomeBase</div>
              <div className="text-[10.5px] text-[#C4DFDE] leading-tight truncate max-w-[160px]">
                {user?.workspace_name || 'Resident Portal'}
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#147A6E] text-white'
                      : 'text-[#E2F1F0] hover:bg-[#1A3E3E] hover:text-white'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-white' : item.iconColor}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user?.role === 'OWNER' && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:flex items-center gap-1.5 text-xs bg-[#183939] border-[#244D4D] text-[#D1E5E4] hover:bg-[#1A3E3E] hover:text-white"
            >
              <Link to="/dashboard">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Owner Dashboard</span>
              </Link>
            </Button>
          )}

          <div className="rounded-lg bg-[#183939] border border-[#244D4D]">
            <NotificationsDropdown
              iconClassName="text-[#FBBF24]"
              triggerClassName="hover:bg-[#1A3E3E] hover:text-white"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[#1A3E3E] transition-colors"
              >
                {showAvatarImg ? (
                  <img
                    src={getDocumentUrl(user.photo_url)}
                    alt={user?.name || 'Resident'}
                    onError={() => setAvatarFailed(true)}
                    className="h-8 w-8 rounded-full object-cover border border-[#17CF97]/40"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-[#147A6E] text-white font-bold flex items-center justify-center text-xs">
                    {initials}
                  </div>
                )}
                <div className="text-left hidden sm:block">
                  <p className="text-[12px] font-semibold text-white leading-none">
                    {user?.name || 'Resident'}
                  </p>
                  <span className="text-[10.5px] text-[#C4DFDE]">
                    {user?.role === 'OWNER' ? 'Owner Preview' : 'Resident'}
                  </span>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>
                <p className="text-xs font-semibold text-[#0F172A]">{user?.name}</p>
                <p className="text-[11px] text-[#475569] truncate">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {isVerified && (
                <DropdownMenuItem asChild>
                  <Link to="/portal/profile" className="gap-2 cursor-pointer text-xs">
                    <User className="h-3.5 w-3.5 text-[#147A6E]" /> My Profile
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => setPasswordModalOpen(true)}
                className="gap-2 cursor-pointer text-xs"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#147A6E]" /> Change Password
              </DropdownMenuItem>
              {user?.role === 'OWNER' && (
                <>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="gap-2 cursor-pointer text-xs">
                      <LayoutDashboard className="h-3.5 w-3.5 text-[#147A6E]" /> Return to Owner Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-[#D63333] gap-2 cursor-pointer text-xs"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Mobile Nav Subbar */}
      <div className="md:hidden flex border-b border-[#E5EAEB] bg-white px-4 py-2 gap-2 overflow-x-auto shrink-0">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                isActive
                  ? 'bg-[#147A6E] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFB]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content View */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto bg-[#F4F6F8]">
        <Outlet />
      </main>

      <ChangePasswordModal open={passwordModalOpen} onOpenChange={setPasswordModalOpen} />
    </div>
  );
}
