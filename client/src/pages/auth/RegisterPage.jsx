import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';

const LANG_STORAGE_KEY = 'homebase-public-lang';

const REGISTER_COPY = {
  en: {
    backHome: 'Back to Home',
    caption: 'Move in smoothly — check your rent, meter readings, and receipts online.',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
    title: 'Create your account',
    subtitle: 'Join your building as a resident or set up an owner workspace.',
    roleTenant: 'Tenant / Resident',
    roleOwner: 'Property Owner',
    ownerDisabledTitle: 'Public owner registration is disabled',
    ownerDisabledDesc:
      'Owner workspaces are provisioned directly by the platform administrator. Switch to Tenant / Resident to join a building.',
    switchToTenant: 'Switch to Tenant',
    signInInstead: 'Sign in instead',
    joinCodeLabel: 'Workspace Join Code',
    joinCodeOpt: '(optional now)',
    joinCodeHelper: 'Get this code from your landlord. Demo code:',
    applyingTo: 'Joining building:',
    nameLabel: 'Full name',
    emailLabel: 'Email address',
    phoneLabel: 'Phone number',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Min 8 characters',
    confirmLabel: 'Confirm password',
    confirmPlaceholder: 'Repeat password',
    creating: 'Creating account...',
    submitTenant: 'Continue to Resident Onboarding',
    submitOwner: 'Create Property Workspace',
    alreadyHave: 'Already have an account?',
    signIn: 'Sign in',
  },
  bn: {
    backHome: 'হোমে ফিরে যান',
    caption: 'সহজেই যুক্ত হোন—অনলাইনে ভাড়া, মিটার রিডিং ও অফিশিয়াল রিসিপ্ট দেখুন।',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    title: 'আপনার অ্যাকাউন্ট তৈরি করুন',
    subtitle: 'ভবনের ভাড়াটিয়া হিসেবে যুক্ত হন অথবা মালিকের ওয়ার্কস্পেস সেটআপ করুন।',
    roleTenant: 'ভাড়াটিয়া (Resident)',
    roleOwner: 'ভবন মালিক (Owner)',
    ownerDisabledTitle: 'পাবলিক ওনার রেজিস্ট্রেশন বন্ধ আছে',
    ownerDisabledDesc:
      'ভবন মালিকের ওয়ার্কস্পেস প্ল্যাটফর্ম অ্যাডমিনের মাধ্যমে তৈরি করা হয়। ভবনে যুক্ত হতে ভাড়াটিয়া অপশন বেছে নিন।',
    switchToTenant: 'ভাড়াটিয়া হিসেবে যুক্ত হন',
    signInInstead: 'সাইন ইন করুন',
    joinCodeLabel: 'ওয়ার্কস্পেস জয়েন কোড',
    joinCodeOpt: '(ঐচ্ছিক)',
    joinCodeHelper: 'বাড়িওয়ালার কাছ থেকে কোডটি নিন। ডেমো কোড:',
    applyingTo: 'যুক্ত হচ্ছেন:',
    nameLabel: 'পূর্ণ নাম',
    emailLabel: 'ইমেইল ঠিকানা',
    phoneLabel: 'ফোন নম্বর',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'কমপক্ষে ৮ অক্ষর',
    confirmLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    confirmPlaceholder: 'আবার পাসওয়ার্ড লিখুন',
    creating: 'অ্যাকাউন্ট তৈরি হচ্ছে...',
    submitTenant: 'ভাড়াটিয়া অনবোর্ডিং শুরু করুন',
    submitOwner: 'প্রপার্টি ওয়ার্কস্পেস তৈরি করুন',
    alreadyHave: 'আগে থেকেই অ্যাকাউন্ট আছে?',
    signIn: 'সাইন ইন',
  },
};

export default function RegisterPage() {
  const { register, registerTenant } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialJoinCode = (() => {
    const fromUrl = (searchParams.get('join') || searchParams.get('code') || '')
      .trim()
      .toUpperCase();
    if (fromUrl) return fromUrl;
    try {
      return (sessionStorage.getItem('homebase_join_code') || '').trim().toUpperCase();
    } catch (_) {
      return '';
    }
  })();

  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch (_) {
      return 'en';
    }
  });
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [workspace, setWorkspace] = useState(null);
  const [bgFailed, setBgFailed] = useState(false);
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

  const setLang = (nextLang) => {
    const valid = nextLang === 'bn' ? 'bn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch (_) {
      // ignore storage restrictions
    }
  };

  useEffect(() => {
    const fromUrl = (searchParams.get('join') || searchParams.get('code') || '')
      .trim()
      .toUpperCase();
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
    let active = true;
    const clean = joinCode.trim().toUpperCase();
    if (!clean || clean.length < 4) {
      setWorkspace(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get(`/public/workspace/${encodeURIComponent(clean)}`)
        .then((res) => {
          if (active && res?.data?.workspace_name) {
            setWorkspace(res.data);
          }
        })
        .catch(() => {
          if (active) setWorkspace(null);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [joinCode]);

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

  const t = REGISTER_COPY[lang];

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
    <div
      className={`min-h-screen flex bg-white text-[#0F172A] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Left Architectural Photo Panel (Desktop — Parity with LoginPage) */}
      <aside className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0E2222] text-white flex-col justify-between p-10 xl:p-12">
        {!bgFailed && (
          <img
            src="/images/hero-dhaka-skyline.jpg"
            alt="Dhaka twilight residential skyline"
            onError={() => setBgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091818]/92 via-[#0E2222]/55 to-[#091818]/45"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
            <HomeBaseIcon size={34} />
            <span className="text-[19px] font-bold tracking-tight text-white">HomeBase</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          {workspace?.workspace_name && (
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold text-white">
              <Building2 className="h-4 w-4 text-[#17CF97]" />
              <span>{workspace.workspace_name}</span>
            </div>
          )}
          <p className="text-[24px] xl:text-[26px] font-semibold leading-snug text-white">
            {t.caption}
          </p>
          <div className="pt-4 border-t border-white/20 text-[12.5px] text-[#D1E5E4]">
            {t.copyright}
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <div className="w-full lg:w-1/2 flex flex-col min-h-screen bg-white">
        {/* Top Utility Row */}
        <header className="px-5 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#334155] hover:text-[#147A6E] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.backHome}</span>
          </Link>

          <div
            className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                lang === 'bn'
                  ? 'bg-[#147A6E] text-white'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              বাং
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                lang === 'en'
                  ? 'bg-[#147A6E] text-white'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Centered Form */}
        <main className="flex-1 flex items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[420px]">
            <div className="space-y-1.5 mb-6">
              <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[#0F172A]">
                {t.title}
              </h1>
              <p className="text-[13.5px] text-[#475569]">{t.subtitle}</p>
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
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t.roleTenant}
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
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t.roleOwner}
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
                  <p className="font-semibold">{t.ownerDisabledTitle}</p>
                  <p className="text-[12px] text-[#A16207]">{t.ownerDisabledDesc}</p>
                  <div className="flex items-center gap-3 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRole('TENANT');
                        setError('');
                      }}
                      className="font-semibold text-[#0F766E] hover:underline"
                    >
                      {t.switchToTenant}
                    </button>
                    <Link to="/login" className="font-semibold text-[#92400E] hover:underline">
                      {t.signInInstead}
                    </Link>
                  </div>
                </div>
              )}

              {role === 'TENANT' && (
                <div className="space-y-1.5">
                  <Label htmlFor="join_code" className="text-[13px] font-medium text-[#334155]">
                    {t.joinCodeLabel}{' '}
                    <span className="text-[#475569] font-normal">{t.joinCodeOpt}</span>
                  </Label>
                  <Input
                    id="join_code"
                    type="text"
                    placeholder="e.g. HB-AZIZUL"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="h-11 rounded-lg border-[#D4DCDF] font-mono uppercase tracking-wider text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
                  />
                  {workspace?.workspace_name ? (
                    <div className="rounded-lg border border-[#147A6E]/25 bg-[#E6F4F1] px-3 py-2 flex items-center gap-2 text-[12.5px] text-[#0F766E] font-medium">
                      <CheckCircle2 className="h-4 w-4 text-[#147A6E] shrink-0" />
                      <span>
                        {t.applyingTo}{' '}
                        <strong className="font-semibold">{workspace.workspace_name}</strong>
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-[#475569]">
                      {t.joinCodeHelper}{' '}
                      <button
                        type="button"
                        onClick={() => setJoinCode('HB-AZIZUL')}
                        className="font-mono font-semibold text-[#147A6E] hover:underline"
                      >
                        HB-AZIZUL
                      </button>
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-[13px] font-medium text-[#334155]">
                  {t.nameLabel}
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
                    {t.emailLabel}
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
                    {t.phoneLabel}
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
                    {t.passwordLabel}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="h-11 pr-9 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="confirm_password"
                    className="text-[13px] font-medium text-[#334155]"
                  >
                    {t.confirmLabel}
                  </Label>
                  <Input
                    id="confirm_password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t.confirmPlaceholder}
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
                    {t.creating}
                  </>
                ) : role === 'TENANT' ? (
                  t.submitTenant
                ) : (
                  t.submitOwner
                )}
              </Button>
            </form>

            {/* Bottom Switch Box (Parity with LoginPage) */}
            <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
              <span className="text-[#475569]">{t.alreadyHave}</span>
              <Link
                to={
                  workspace?.join_code
                    ? `/login?code=${encodeURIComponent(workspace.join_code)}`
                    : '/login'
                }
                className="inline-flex items-center gap-1 font-semibold text-[#147A6E] hover:text-[#0F5E55] shrink-0"
              >
                {t.signIn}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
