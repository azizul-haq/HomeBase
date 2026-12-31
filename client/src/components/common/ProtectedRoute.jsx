import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getDefaultRouteForUser } from '@/lib/utils';

function getHumanRoleLabel(user) {
  if (!user) return 'Member';
  if (user.role === 'SUPER_ADMIN') return 'Super Admin';
  if (user.role === 'OWNER') return 'Property Owner';
  if (user.role === 'TENANT') return 'Resident';
  if (user.role === 'MANAGER') {
    const perms = Array.isArray(user.permissions) ? user.permissions : [];
    const opsOnly = ['maintenance.manage', 'complaint.manage', 'notice.manage'];
    if (perms.length > 0 && perms.every((p) => opsOnly.includes(p))) {
      return 'Maintenance Staff';
    }
    return 'Property Manager';
  }
  return user.role;
}

export function ProtectedRoute({ roles, permission, children }) {
  const { user, isAuthenticated, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginPath = location.pathname.startsWith('/super-admin')
      ? '/super-admin/login'
      : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  // Check role authorization
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-destructive/30">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-6 w-6" />
              <h1 className="text-lg font-semibold leading-none tracking-tight">403 Access Denied</h1>
            </div>
            <CardDescription>
              Your current role (<strong>{getHumanRoleLabel(user)}</strong>) does not have access to this page.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Please contact your property owner to grant appropriate permissions or return to your main dashboard.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild variant="outline" className="gap-2">
              <Link to={getDefaultRouteForUser(user)}>
                <ArrowLeft className="h-4 w-4" /> Back to Workspace
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Check granular permission authorization
  const hasRequiredPermission = !permission
    ? true
    : Array.isArray(permission)
      ? permission.some((p) => hasPermission(p))
      : hasPermission(permission);
  const permissionLabel = Array.isArray(permission) ? permission.join(' or ') : permission;

  if (!hasRequiredPermission) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-destructive/30">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-6 w-6" />
              <h1 className="text-lg font-semibold leading-none tracking-tight">Permission Required</h1>
            </div>
            <CardDescription>
              Missing privilege: <code>{permissionLabel}</code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              You need the <strong>{permissionLabel}</strong> permission code to view or perform operations on this section.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild variant="outline" className="gap-2">
              <Link to={getDefaultRouteForUser(user)}>
                <ArrowLeft className="h-4 w-4" /> Back to Workspace
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return children ? children : <Outlet />;
}
