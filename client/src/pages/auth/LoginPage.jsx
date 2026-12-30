import React, { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { getDefaultRouteForUser } from '@/lib/utils';

const DEMO_ACCOUNTS = [
  { label: 'Owner', email: 'azizul@ams.com', password: 'Password123!' },
  { label: 'Manager', email: 'manager.azizul@ams.com', password: 'Password123!' },
  { label: 'Maintenance', email: 'maint.azizul@ams.com', password: 'Password123!' },
  { label: 'Tenant', email: 'tanvir.ahmed@ams.com', password: 'Password123!' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/dashboard';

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
    <div className="w-full max-w-[400px] mx-auto">
      <div className="space-y-1.5 mb-7">
        <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#0F172A]">
          Sign in to your workspace
        </h2>
        <p className="text-[13.5px] text-[#475569]">
          Enter your email and password to open your dashboard or resident portal.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {sessionExpired && !error && (
          <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D97706]" />
            <span>Your session has expired. Please sign in again.</span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-medium text-[#334155]">
            Email address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="h-11 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[13px] font-medium text-[#334155]">
            Password
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="h-11 rounded-lg pr-10 border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold text-[14px] mt-1"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>

      <p className="text-[13px] text-[#475569] mt-5">
        New resident?{' '}
        <Link to="/register" className="text-[#147A6E] font-semibold hover:underline">
          Join with a Workspace Code
        </Link>
      </p>

      {/* Subtle Demo Switcher */}
      <div className="mt-8 pt-6 border-t border-[#E5EAEB]">
        <p className="text-[11.5px] font-medium text-[#475569] mb-2.5">
          Quick fill demo credentials
        </p>
        <div className="flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((acc) => {
            const isSelected = email === acc.email;
            return (
              <button
                key={acc.label}
                type="button"
                onClick={() => handleSelectDemo(acc)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors ${
                  isSelected
                    ? 'border-[#147A6E] bg-[#E6F4F2] text-[#0F766E]'
                    : 'border-[#D4DCDF] bg-white text-[#334155] hover:border-[#147A6E]/50 hover:text-[#0F172A]'
                }`}
              >
                {acc.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
