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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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
    subtitle: 'Join your building as a resident or request a new building workspace.',
    roleTenant: 'Tenant / Resident',
    roleOwner: 'Property Owner',
    joinCodeLabel: 'Building Join Code *',
    joinCodeRequiredErr: 'Please enter the Building Join Code provided by your landlord.',
    needDemoToggle: 'Need a demo code?',
    needDemoText: 'For reviewer testing, use',
    applyingTo: 'Joining',
    nameLabel: 'Full name',
    emailLabel: 'Email address',
    phoneLabel: 'Phone number',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Min 8 characters',
    confirmLabel: 'Confirm password',
    confirmPlaceholder: 'Repeat password',
    creating: 'Creating account...',
    submitTenant: 'Continue to Resident Onboarding',
    alreadyHave: 'Already have an account?',
    signIn: 'Sign in',
    ownerCard: {
      badge: 'Managed Onboarding',
      title: 'Setting up HomeBase for your buildings?',
      desc: 'Every Property Owner workspace is provisioned by our onboarding team with your building setup, Join QR code, and chosen Half-Yearly or Yearly plan.',
      bullets: [
        'One-time setup & guided onboarding',
        'Isolated workspace with custom Join Code & QR',
        'Half-Yearly & Yearly maintenance plans',
      ],
      primaryBtn: 'Request Building Setup',
      secondaryBtn: 'View Plans & Pricing',
      alreadyProvisioned: 'Already provisioned?',
      signInLink: 'Sign in',
    },
  },
  bn: {
    backHome: 'হোমে ফিরে যান',
    caption: 'সহজেই যুক্ত হোন—অনলাইনে ভাড়া, মিটার রিডিং ও অফিশিয়াল রিসিপ্ট দেখুন।',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    title: 'আপনার অ্যাকাউন্ট তৈরি করুন',
    subtitle: 'ভবনের ভাড়াটিয়া হিসেবে যুক্ত হন অথবা নতুন ভবন সেটআপের অনুরোধ করুন।',
    roleTenant: 'ভাড়াটিয়া (Resident)',
    roleOwner: 'ভবন মালিক (Owner)',
    joinCodeLabel: 'ভবন জয়েন কোড *',
    joinCodeRequiredErr: 'অনুগ্রহ করে আপনার বাড়িওয়ালার দেওয়া ভবন জয়েন কোডটি লিখুন।',
    needDemoToggle: 'ডেমো কোড প্রয়োজন?',
    needDemoText: 'রিভিউ পরীক্ষার জন্য ব্যবহার করুন',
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
    alreadyHave: 'আগে থেকেই অ্যাকাউন্ট আছে?',
    signIn: 'সাইন ইন',
    ownerCard: {
      badge: 'ম্যানেজড অনবোর্ডিং',
      title: 'আপনার ভবনের জন্য HomeBase সেটআপ করতে চান?',
      desc: 'প্রতিটি বাড়িওয়ালার ওয়ার্কস্পেস আমাদের অনবোর্ডিং টিম আপনার ভবনের ফ্ল্যাট সংখ্যা ও প্ল্যান অনুযায়ী সেটআপ করে দেয়।',
      bullets: [
        'এককালীন সেটআপ ও গাইডেড অনবোর্ডিং',
        'কাস্টম জয়েন কোড ও QR সহ আলাদা ওয়ার্কস্পেস',
        'ষাণ্মাসিক ও বাৎসরিক রক্ষণাবেক্ষণ প্যাকেজ',
      ],
      primaryBtn: 'ভবন সেটআপের অনুরোধ',
      secondaryBtn: 'প্যাকেজ ও মূল্য দেখুন',
      alreadyProvisioned: 'আগে থেকেই ওয়ার্কস্পেস আছে?',
      signInLink: 'সাইন ইন করুন',
    },
  },
};

export default function RegisterPage() {
  const { registerTenant } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = (searchParams.get('token') || '').trim();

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
  const [showDemoHint, setShowDemoHint] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [role, setRole] = useState('TENANT');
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

  const t = REGISTER_COPY[lang];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanJoin = joinCode.trim().toUpperCase();
    if (!cleanJoin && !inviteToken) {
      setError(t.joinCodeRequiredErr);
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
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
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

        {/* Centered Form / Managed Owner Onboarding Card */}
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

            {role === 'OWNER' ? (
              <div className="rounded-2xl border border-[#147A6E]/25 bg-[#F8FAFC] p-6 space-y-5">
                <div className="space-y-2">
                  <span className="inline-block rounded-full bg-[#E6F4F1] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#147A6E]">
                    {t.ownerCard.badge}
                  </span>
                  <h2 className="text-[20px] font-bold text-[#0F172A] leading-snug">
                    {t.ownerCard.title}
                  </h2>
                  <p className="text-[13.5px] text-[#475569] leading-relaxed">
                    {t.ownerCard.desc}
                  </p>
                </div>

                <ul className="space-y-2.5 text-[13.5px] text-[#334155]">
                  {t.ownerCard.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2.5 pt-1">
                  <Link
                    to="/contact"
                    className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors"
                  >
                    {t.ownerCard.primaryBtn}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/pricing"
                    className="w-full inline-flex items-center justify-center h-10 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[13.5px] font-semibold transition-colors"
                  >
                    {t.ownerCard.secondaryBtn}
                  </Link>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-[13px]">
                  <span className="text-[#475569]">{t.ownerCard.alreadyProvisioned}</span>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 font-semibold text-[#147A6E] hover:underline"
                  >
                    {t.ownerCard.signInLink}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="join_code" className="text-[13px] font-medium text-[#334155]">
                      {t.joinCodeLabel}
                    </Label>
                    <Input
                      id="join_code"
                      type="text"
                      required={!inviteToken}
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
                          <strong className="font-semibold">{workspace.workspace_name}</strong> ·{' '}
                          <span className="font-mono">{workspace.join_code}</span>
                        </span>
                      </div>
                    ) : (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowDemoHint((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#475569] hover:text-[#147A6E] transition-colors"
                        >
                          <span>{t.needDemoToggle}</span>
                          {showDemoHint ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                        {showDemoHint && (
                          <p className="text-[11.5px] text-[#475569] mt-1">
                            {t.needDemoText}{' '}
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
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-[13px] font-medium text-[#334155]">
                      {t.nameLabel}
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="e.g. Tanvir Ahmed"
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
                        required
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
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        {t.creating}
                      </>
                    ) : (
                      t.submitTenant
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
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
