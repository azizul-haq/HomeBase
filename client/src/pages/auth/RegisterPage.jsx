import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';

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

  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [role, setRole] = useState('TENANT');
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
    const fromUrl = (searchParams.get('join') || '').trim().toUpperCase();
    if (fromUrl) {
      setJoinCode(fromUrl);
      try {
        sessionStorage.setItem('homebase_join_code', fromUrl);
      } catch (_) {
        // ignore storage errors
      }
      setRole('TENANT');
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    async function loadSignupConfig() {
      try {
        const res = await api.get('/auth/config');
        if (!cancelled && res?.data?.allow_public_owner_signup === false) {
          setAllowOwnerSignup(false);
        }
      } catch (_) {
        // Server-side 403 still protects owner registration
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
      setError(
        'Public owner registration is currently disabled. Please contact the platform administrator to provision your workspace.'
      );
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

    const cleanJoin = joinCode.trim().toUpperCase();

    setLoading(true);
    try {
      if (role === 'TENANT') {
        if (cleanJoin) {
          try {
            sessionStorage.setItem('homebase_join_code', cleanJoin);
          } catch (_) {
            // ignore storage errors
          }
        }
        await registerTenant({ name, email, password, phone: phone || undefined });
        navigate(
          cleanJoin
            ? `/portal/onboarding?join=${encodeURIComponent(cleanJoin)}`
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
        setError(
          'Public owner registration is currently disabled. Property Owner workspaces are provisioned by the platform administrator.'
        );
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] mx-auto">
      <div className="space-y-1.5 mb-6">
        <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#0F172A]">
          Create your account
        </h2>
        <p className="text-[13.5px] text-[#64748B]">
          Join your building as a resident or set up an owner workspace.
        </p>
      </div>

      {/* Segmented Role Toggle */}
      <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F4F7FA] border border-[#E5EAEB] mb-5">
        <button
          type="button"
          onClick={() => {
            setRole('TENANT');
            setError('');
          }}
          className={`h-9 rounded-md text-[13px] font-semibold transition-colors ${
            role === 'TENANT'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          Tenant / Resident
        </button>
        <button
          type="button"
          onClick={() => {
            setRole('OWNER');
            setError('');
          }}
          className={`h-9 rounded-md text-[13px] font-semibold transition-colors ${
            role === 'OWNER'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          Property Owner
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {role === 'OWNER' && !allowOwnerSignup && (
          <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[12.5px] text-[#92400E] space-y-1.5">
            <p className="font-semibold">Public owner registration is disabled</p>
            <p className="text-[12px] text-[#A16207]">
              Owner workspaces are provisioned directly by the platform administrator. Switch to Tenant / Resident to join a building.
            </p>
            <div className="flex items-center gap-3 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setRole('TENANT');
                  setError('');
                }}
                className="font-semibold text-[#0F766E] hover:underline"
              >
                Switch to Tenant
              </button>
              <Link to="/login" className="font-semibold text-[#92400E] hover:underline">
                Sign in instead
              </Link>
            </div>
          </div>
        )}

        {role === 'TENANT' && (
          <div className="space-y-1.5">
            <Label htmlFor="join_code" className="text-[13px] font-medium text-[#334155]">
              Workspace Join Code{' '}
              <span className="text-[#94A3B8] font-normal">(optional now)</span>
            </Label>
            <Input
              id="join_code"
              type="text"
              placeholder="e.g. HB-AZIZUL"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="h-11 rounded-lg border-[#D4DCDF] font-mono uppercase tracking-wider text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
            />
            <p className="text-[11.5px] text-[#64748B]">
              Get this code from your landlord. Demo code:{' '}
              <button
                type="button"
                onClick={() => setJoinCode('HB-AZIZUL')}
                className="font-mono font-semibold text-[#147A6E] hover:underline"
              >
                HB-AZIZUL
              </button>
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-[13px] font-medium text-[#334155]">
            Full name
          </Label>
          <Input
            id="name"
            type="text"
            placeholder={role === 'TENANT' ? 'e.g. Tanvir Ahmed' : 'e.g. Md. Azizul Haque'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="h-11 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <Label htmlFor="phone" className="text-[13px] font-medium text-[#334155]">
              Phone number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="01712345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required={role === 'TENANT'}
              className="h-11 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] font-medium text-[#334155]">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                className="h-11 rounded-lg pr-10 border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm_password" className="text-[13px] font-medium text-[#334155]">
              Confirm password
            </Label>
            <Input
              id="confirm_password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="h-11 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold text-[14px]"
          disabled={loading || (role === 'OWNER' && !allowOwnerSignup)}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Creating account...
            </>
          ) : role === 'TENANT' ? (
            'Continue to Resident Onboarding'
          ) : (
            'Create Property Workspace'
          )}
        </Button>
      </form>

      <p className="text-[13px] text-[#64748B] mt-5">
        Already have an account?{' '}
        <Link to="/login" className="text-[#147A6E] font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
