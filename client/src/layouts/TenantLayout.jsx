import React from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  Home,
  Receipt,
  Wrench,
  LogOut,
  Building2,
  User,
  ShieldCheck,
  ArrowLeft,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { HomeBaseLogo } from '@/components/common/HomeBaseLogo';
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

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isVerified = user?.role === 'OWNER' || user?.tenant_status === 'ACTIVE';

  // If tenant is pending or unverified and trying to access portal dashboard/invoices/service-desk, redirect to onboarding
  if (user?.role === 'TENANT' && !isVerified && location.pathname !== '/portal/onboarding') {
    return <Navigate to="/portal/onboarding" replace />;
  }

  const navLinks = isVerified
    ? [
        { label: 'My Home', path: '/portal/dashboard', icon: Home },
        { label: 'Invoices & Payments', path: '/portal/invoices', icon: Receipt },
        { label: 'Service Desk', path: '/portal/service-desk', icon: Wrench },
        { label: 'Verification Profile', path: '/portal/onboarding', icon: ShieldCheck },
      ]
    : [
        { label: 'Onboarding & Verification', path: '/portal/onboarding', icon: ShieldCheck },
      ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-muted/20">
      {/* Top Header */}
      <header className="h-16 shrink-0 flex items-center justify-between px-4 sm:px-8 border-b bg-card z-30 shadow-sm">
        <div className="flex items-center gap-6">
          <Link to={isVerified ? "/portal/dashboard" : "/portal/onboarding"} className="flex items-center">
            <HomeBaseLogo className="h-7" />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'OWNER' && (
            <Button asChild variant="outline" size="sm" className="hidden sm:flex items-center gap-1.5 text-xs border-primary/40 text-primary hover:bg-primary/10">
              <Link to="/dashboard">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Owner Dashboard</span>
              </Link>
            </Button>
          )}

          <ThemeToggle />
          <NotificationsDropdown />

          <Separator orientation="vertical" className="h-6" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 px-2">
                <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
                  {user?.name?.charAt(0) || 'T'}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold leading-none">{user?.name || 'Resident'}</p>
                  <span className="text-[10px] text-muted-foreground font-mono">{user?.role || 'TENANT'}</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>
                <p className="text-xs font-semibold">{user?.name}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {user?.role === 'OWNER' && (
                <>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="gap-2 cursor-pointer text-xs">
                      <LayoutDashboard className="h-3.5 w-3.5 text-primary" /> Return to Owner Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={handleLogout} className="text-destructive gap-2 cursor-pointer text-xs">
                <LogOut className="h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Mobile Nav Subbar */}
      <div className="md:hidden flex border-b bg-card px-4 py-2 gap-2 overflow-x-auto shrink-0">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content View */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
