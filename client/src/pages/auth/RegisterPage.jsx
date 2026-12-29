import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  UserPlus,
  Loader2,
  AlertCircle,
  Building2,
  Home,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function RegisterPage() {
  const { register, registerTenant } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialJoinCode = (() => {
    const fromUrl = (searchParams.get('join') || '').trim().toUpperCase();
    if (fromUrl) return fromUrl;
    try {
      return (sessionStorage.getItem('homebase_join_code') || '').trim().toUpperCase();
    } catch (_) {
      return '';
    }
  })();

  const [joinCode] = useState(initialJoinCode);
  // Role toggle: 'OWNER' | 'TENANT'
  const [role, setRole] = useState('TENANT');

  useEffect(() => {
    const fromUrl = (searchParams.get('join') || '').trim().toUpperCase();
    if (fromUrl) {
      try {
        sessionStorage.setItem('homebase_join_code', fromUrl);
      } catch (_) {
        // ignore storage errors
      }
      setRole('TENANT');
    }
  }, [searchParams]);
  const [allowOwnerSignup, setAllowOwnerSignup] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadSignupConfig() {
      try {
        const res = await api.get('/auth/config');
        if (!cancelled && res?.data?.allow_public_owner_signup === false) {
          setAllowOwnerSignup(false);
        }
      } catch (_) {
        // Keep default; server-side 403 handling still protects registration
      }
    }
    loadSignupConfig();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (role === 'OWNER' && !allowOwnerSignup) {
      setError('Public owner registration is currently disabled. Please contact the platform administrator to provision your workspace.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must contain at least one letter and one number');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (phone && !/^01[3-9]\d{8}$/.test(phone)) {
      setError('Phone must be a valid 11-digit BD number (e.g. 01712345678)');
      return;
    }

    setLoading(true);
    try {
      if (role === 'TENANT') {
        if (joinCode) {
          try {
            sessionStorage.setItem('homebase_join_code', joinCode);
          } catch (_) {
            // ignore storage errors
          }
        }
        await registerTenant({ name, email, password, phone: phone || undefined });
        // Tenants proceed immediately to the self-onboarding verification page
        navigate(
          joinCode
            ? `/portal/onboarding?join=${encodeURIComponent(joinCode)}`
            : '/portal/onboarding',
          { replace: true }
        );
      } else {
        await register({ name, email, password, phone: phone || undefined });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      if (role === 'OWNER' && err?.status === 403) {
        setAllowOwnerSignup(false);
        setError('Public owner registration is currently disabled. Property Owner workspaces are provisioned by the platform administrator.');
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-xl border-[#E5EAEB] bg-white rounded-[14px] w-full max-w-lg mx-auto">
      <CardHeader className="space-y-1 text-center pb-4">
        <CardTitle className="text-2xl font-bold tracking-tight text-[#0F172A]">Create Your HomeBase Account</CardTitle>
        <CardDescription className="text-[#64748B]">
          Choose your account type below to get started with property management or resident services.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 text-sm rounded-md bg-[#FEF2F2] text-[#D63333] border border-[#FECACA]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Role Selection Tabs */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Select Account Type
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {/* Tenant / Resident Option */}
              <button
                type="button"
                onClick={() => setRole('TENANT')}
                className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all ${
                  role === 'TENANT'
                    ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/30'
                    : 'border-border/70 bg-card hover:bg-accent/40'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className={`p-1.5 rounded-lg ${role === 'TENANT' ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                    <Home className="h-4 w-4" />
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      role === 'TENANT' ? 'border-emerald-500/40 text-emerald-600 bg-emerald-500/10' : 'text-muted-foreground'
                    }`}
                  >
                    Resident
                  </Badge>
                </div>
                <span className="font-semibold text-sm text-foreground">Tenant / Resident</span>
                <span className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                  Apply for tenancy & submit verification
                </span>
              </button>

              {/* Property Owner Option */}
              <button
                type="button"
                onClick={() => setRole('OWNER')}
                className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all ${
                  role === 'OWNER'
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                    : 'border-border/70 bg-card hover:bg-accent/40'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className={`p-1.5 rounded-lg ${role === 'OWNER' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    <Building2 className="h-4 w-4" />
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      !allowOwnerSignup
                        ? 'border-amber-500/40 text-amber-700 bg-amber-500/10'
                        : role === 'OWNER'
                        ? 'border-primary/40 text-primary bg-primary/10'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {allowOwnerSignup ? 'Admin' : 'Invite Only'}
                  </Badge>
                </div>
                <span className="font-semibold text-sm text-foreground">Property Owner</span>
                <span className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                  Manage buildings, leases & automated rent
                </span>
              </button>
            </div>
          </div>

          {/* Dynamic Role Explanatory Banner */}
          {role === 'TENANT' ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-foreground flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">Resident Self-Onboarding</p>
                <p className="text-[11px] text-muted-foreground">
                  After signing up, you will immediately fill out your verification application (NID, personal details, and property selection) for property manager approval.
                </p>
                {joinCode && (
                  <p className="inline-flex items-center gap-1.5 rounded-md bg-white border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-[#0F766E]">
                    Joining workspace via Join Code:{' '}
                    <span className="font-mono font-bold tracking-wider">{joinCode}</span>
                  </p>
                )}
              </div>
            </div>
          ) : !allowOwnerSignup ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-semibold text-amber-800 dark:text-amber-300">Public Owner Registration Disabled</p>
                <p className="text-[11px] text-muted-foreground">
                  Property Owner workspaces are provisioned directly by the platform administrator. If you already have an owner account, please sign in — or switch to Tenant / Resident registration.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('TENANT');
                      setError('');
                    }}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    Switch to Tenant / Resident
                  </button>
                  <Link to="/login" className="text-[11px] font-semibold text-primary hover:underline">
                    Sign in instead
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground flex items-start gap-2.5">
              <Building2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-primary">Full Property Workspace</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Register your property portfolio to manage buildings, units, tenant verifications, and financial accounts.
                </p>
              </div>
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder={role === 'TENANT' ? 'e.g. Tanvir Ahmed' : 'e.g. Md. Azizul Haque'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder={role === 'TENANT' ? 'resident@example.com' : 'owner@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone Number (01XXXXXXXXX)</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="01712345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required={role === 'TENANT'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm_password">Confirm Password</Label>
              <Input
                id="confirm_password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 pt-2">
          <Button
            type="submit"
            className="w-full gap-2 bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            disabled={loading || (role === 'OWNER' && !allowOwnerSignup)}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : role === 'TENANT' ? (
              <>
                <UserPlus className="h-4 w-4" /> Proceed to Tenant Onboarding <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <Building2 className="h-4 w-4" /> Register Property Workspace
              </>
            )}
          </Button>

          <p className="text-xs text-center text-[#64748B]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#147A6E] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
