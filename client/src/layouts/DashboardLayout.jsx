import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  Home,
  Users,
  FileText,
  CreditCard,
  Gauge,
  Receipt,
  Wrench,
  MessageSquareWarning,
  Bell,
  Settings,
  ShieldCheck,
  History,
  Menu,
  X,
  LogOut,
  ChevronDown,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { ChangePasswordModal } from '@/components/common/ChangePasswordModal';
import { NotificationsDropdown } from '@/components/common/NotificationsDropdown';
import { HomeBaseLogo } from '@/components/common/HomeBaseLogo';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Buildings', path: '/buildings', icon: Building2, permission: 'building.manage' },
  { label: 'Units & Vacancy', path: '/units', icon: Home, permission: 'unit.manage' },
  { label: 'Tenants', path: '/tenants', icon: Users, permission: 'tenant.manage' },
  { label: 'Agreements / Move-In', path: '/agreements', icon: FileText, permission: 'agreement.manage' },
  { label: 'Meter Readings', path: '/billing/meter-readings', icon: Gauge, permission: 'meter.enter' },
  { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'invoice.manage' },
  { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'payment.collect' },
  { label: 'Dues & Aging', path: '/billing/dues', icon: History, permission: 'invoice.manage' },
  { label: 'Expenses', path: '/expenses', icon: Receipt, permission: 'expense.manage' },
  { label: 'Maintenance', path: '/operations/maintenance', icon: Wrench, permission: 'maintenance.manage' },
  { label: 'Complaints', path: '/operations/complaints', icon: MessageSquareWarning, permission: 'complaint.manage' },
  { label: 'Notices', path: '/operations/notices', icon: Bell, permission: 'notice.manage' },
  { label: 'Staff & Roles', path: '/staff', icon: ShieldCheck, ownerOnly: true },
  { label: 'Bill Types', path: '/billing/bill-types', icon: Settings, ownerOnly: true },
  { label: 'Activity Log', path: '/activity-log', icon: History, ownerOnly: true },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { user, logout, hasPermission } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Filter navigation items by role and permissions
  const visibleNavItems = navItems.filter((item) => {
    if (!user) return false;
    if (user.role === 'OWNER') return true;
    if (item.ownerOnly) return false;
    if (item.permission) return hasPermission(item.permission);
    return true;
  });

  return (
    <div className="h-screen flex overflow-hidden bg-muted/20">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r flex flex-col transition-transform duration-300 md:static md:translate-x-0 h-full ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 shrink-0 flex items-center justify-between px-5 border-b">
          <Link to="/dashboard" className="flex items-center">
            <HomeBaseLogo className="h-7" />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t bg-card/50 shrink-0">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate max-w-[120px]">{user?.name || 'Workspace'}</span>
            <Badge variant="outline" className="text-[10px] font-mono">
              {user?.role || 'GUEST'}
            </Badge>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Navbar: Fixed and does not scroll with page content */}
        <header className="h-16 shrink-0 flex items-center justify-between px-6 border-b bg-card z-30">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link to="/dashboard" className="flex items-center md:hidden">
              <HomeBaseLogo className="h-7" />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'OWNER' && (
              <Button asChild variant="outline" size="sm" className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                <Link to="/portal">
                  <Home className="h-3.5 w-3.5 text-primary" />
                  <span>Tenant Portal View</span>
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
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                  <span className="text-sm font-medium hidden md:inline-block">
                    {user?.name || 'My Account'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user?.role === 'OWNER' && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/portal" className="gap-2 cursor-pointer">
                        <Home className="h-4 w-4 text-primary" /> Tenant Portal View
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  onClick={() => setPasswordModalOpen(true)}
                  className="gap-2 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" /> Change Password
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive gap-2 cursor-pointer">
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-y-auto">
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
