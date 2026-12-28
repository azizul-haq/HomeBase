import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Loader2, AlertCircle, Crown, Shield, Wrench, Home, Sparkles, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/dashboard';

  const demoAccounts = [
    {
      role: 'Owner Admin',
      email: 'azizul@ams.com',
      password: 'Password123!',
      icon: Crown,
      badge: 'Full Workspace',
      badgeClass: 'bg-[#E6F4F2] text-[#0F766E] border-[#147A6E]/25',
    },
    {
      role: 'Property Manager',
      email: 'manager.azizul@ams.com',
      password: 'Password123!',
      icon: Shield,
      badge: 'Billing & Leasing',
      badgeClass: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
    },
    {
      role: 'Maintenance Staff',
      email: 'maint.azizul@ams.com',
      password: 'Password123!',
      icon: Wrench,
      badge: 'Field Operations',
      badgeClass: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    },
    {
      role: 'Tenant Resident',
      email: 'tanvir.ahmed@ams.com',
      password: 'Password123!',
      icon: Home,
      badge: 'Resident Portal',
      badgeClass: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    },
  ];

  const handleSelectDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      const defaultRoute = getDefaultRouteForUser(loggedUser);
      if (loggedUser?.role === 'SUPER_ADMIN' || loggedUser?.role === 'TENANT') {
        navigate(defaultRoute, { replace: true });
      } else if (
        loggedUser?.role === 'MANAGER' &&
        !loggedUser?.permissions?.includes('report.view')
      ) {
        navigate(
          from && from !== '/' && from !== '/dashboard' ? from : defaultRoute,
          { replace: true }
        );
      } else {
        navigate(from === '/dashboard' || from === '/' ? defaultRoute : from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-xl border-[#E5EAEB] bg-white rounded-[14px] w-full max-w-lg mx-auto">
      <CardHeader className="space-y-1 text-center pb-3">
        <div className="mx-auto flex justify-center mb-2">
          <HomeBaseIcon className="h-12 w-12" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Sign In to HomeBase
        </CardTitle>
        <CardDescription className="text-[#64748B]">
          Access your property management workspace or resident tenant portal.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-sm rounded-md bg-[#FEF2F2] text-[#D63333] border border-[#FECACA]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Demo Credentials */}
          <div className="rounded-xl border border-[#E5EAEB] bg-[#F8FAFB] p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
              <Sparkles className="h-3.5 w-3.5 text-[#147A6E]" />
              <span>Quick Demo Accounts (Click to Fill)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demoAccounts.map((acc) => {
                const Icon = acc.icon;
                const isSelected = email === acc.email;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all text-xs ${
                      isSelected
                        ? 'border-[#147A6E] bg-[#E6F4F2]/60 shadow-sm ring-1 ring-[#147A6E]'
                        : 'border-[#E5EAEB] bg-white hover:border-[#147A6E]/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 w-full font-semibold text-[#0F172A]">
                      <Icon className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
                      <span className="truncate">{acc.role}</span>
                    </div>
                    <Badge variant="outline" className={`mt-1.5 text-[9.5px] px-1.5 py-0 h-4 ${acc.badgeClass}`}>
                      {acc.badge}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[#334155]">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[#334155]">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your account password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="pr-9 border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-3.5 pt-2">
          <Button
            type="submit"
            className="w-full gap-2 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            disabled={loading}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Sign In
          </Button>

          <div className="text-xs text-center text-[#64748B] space-y-1.5">
            <p>
              New here?{' '}
              <Link to="/register" className="text-[#147A6E] font-semibold hover:underline">
                Create an account
              </Link>{' '}
              (Property Owner or Tenant)
            </p>
            <p>
              <Link
                to="/super-admin/login"
                className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#122D2D] hover:underline"
              >
                <ShieldCheck className="h-3 w-3" /> Platform Administrator Sign In
              </Link>
            </p>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
