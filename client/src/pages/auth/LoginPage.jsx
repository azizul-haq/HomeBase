import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mail,
} from 'lucide-react';
import { getDefaultRouteForUser } from '@/lib/utils';

const LANG_STORAGE_KEY = 'homebase-public-lang';
const REMEMBER_EMAIL_KEY = 'homebase-remembered-email';

const DEMO_ACCOUNTS = [
  { label: 'Owner', email: 'azizul@ams.com', password: 'Password123!' },
  { label: 'Manager', email: 'manager.azizul@ams.com', password: 'Password123!' },
  { label: 'Maintenance', email: 'maint.azizul@ams.com', password: 'Password123!' },
  { label: 'Tenant', email: 'tanvir.ahmed@ams.com', password: 'Password123!' },
];

const LOGIN_COPY = {
  en: {
    caption: 'Manage your buildings in one place.',
    workspaceLeftSub: 'Authorized building portal for owners, staff, and residents.',
    copyright: '© 2026 HomeBase · Dhaka',
    portalBadge: 'Building Portal',
    switchBuilding: 'Not your building? Switch',
    invalidSlugNote: 'We could not find an active building for that link. Sign in below or switch buildings.',
    useStandardLogin: 'Use standard sign in',
    titleDefault: 'Sign in',
    titleBrandedPrefix: 'Sign in to ',
    subtitleDefault: 'Enter your email and password to continue.',
    subtitleBrandedPrefix: 'Enter your email and password for ',
    expired: 'Your session has expired. Please sign in again.',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    rememberEmail: 'Remember my email',
    forgotLink: 'Forgot password?',
    resetTitle: 'Reset password',
    resetSubtitle: 'Enter your account email and we will send a password reset link.',
    resetSendBtn: 'Send Reset Link',
    resetSendingBtn: 'Sending...',
    resetSuccessFallback:
      'If an account exists for that email, a password reset link has been sent. Tenants and staff can also ask their building owner to reset access.',
    resetCancel: 'Close',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    residentPrompt: 'New resident moving in?',
    residentLinkDefault: 'Join with Building Code',
    residentLinkBrandedPrefix: 'Register for ',
    demoToggle: 'Demo Accounts',
  },
  bn: {
    caption: 'এক জায়গায় আপনার সব ভবন পরিচালনা করুন।',
    workspaceLeftSub: 'ভবন মালিক, স্টাফ ও ভাড়াটিয়াদের জন্য অনুমোদিত পোর্টাল।',
    copyright: '© ২০২৬ HomeBase · ঢাকা',
    portalBadge: 'ভবন পোর্টাল',
    switchBuilding: 'আপনার ভবন নয়? পরিবর্তন করুন',
    invalidSlugNote: 'এই লিংকের জন্য কোনো সক্রিয় ভবন পাওয়া যায়নি। নিচে সাইন ইন করুন।',
    useStandardLogin: 'সাধারণ লগইন ব্যবহার করুন',
    titleDefault: 'সাইন ইন',
    titleBrandedSuffix: '-এ সাইন ইন',
    subtitleDefault: 'চালিয়ে যেতে আপনার ইমেইল ও পাসওয়ার্ড দিন।',
    subtitleBrandedSuffix: '-এ প্রবেশ করতে ইমেইল ও পাসওয়ার্ড দিন।',
    expired: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার সাইন ইন করুন।',
    emailLabel: 'ইমেইল ঠিকানা',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
    rememberEmail: 'আমার ইমেইল মনে রাখুন',
    forgotLink: 'পাসওয়ার্ড ভুলে গেছেন?',
    resetTitle: 'পাসওয়ার্ড রিসেট করুন',
    resetSubtitle: 'আপনার অ্যাকাউন্টের ইমেইল দিন, আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেব।',
    resetSendBtn: 'রিসেট লিংক পাঠান',
    resetSendingBtn: 'পাঠানো হচ্ছে...',
    resetSuccessFallback:
      'এই ইমেইলে কোনো অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হয়েছে। ভাড়াটিয়া ও স্টাফরা ভবন মালিকের মাধ্যমেও পাসওয়ার্ড রিসেট করতে পারবেন।',
    resetCancel: 'বন্ধ করুন',
    signIn: 'সাইন ইন',
    signingIn: 'সাইন ইন হচ্ছে...',
    residentPrompt: 'নতুন ভাড়াটিয়া হিসেবে উঠছেন?',
    residentLinkDefault: 'ভবন কোড দিয়ে যুক্ত হন',
    residentLinkBrandedSuffix: '-এ নিবন্ধন করুন',
    demoToggle: 'ডেমো অ্যাকাউন্ট',
  },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug: routeSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === '1';
  const queryCode = (searchParams.get('code') || searchParams.get('join') || '').trim();
  const lookupIdentifier = (routeSlug || queryCode).trim();

  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch (_) {
      return 'en';
    }
  });

  const [rememberEmail, setRememberEmail] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch (_) {
      return false;
    }
  });
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
    } catch (_) {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetError, setResetError] = useState('');
  const [showDemos, setShowDemos] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [workspace, setWorkspace] = useState(null);
  const [slugInvalid, setSlugInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!lookupIdentifier) {
      setWorkspace(null);
      setSlugInvalid(false);
      return undefined;
    }
    setSlugInvalid(false);
    api
      .get(`/public/workspace/${encodeURIComponent(lookupIdentifier)}`)
      .then((res) => {
        if (active && res?.data?.workspace_name) {
          setWorkspace(res.data);
          setSlugInvalid(false);
        }
      })
      .catch(() => {
        if (active) {
          setWorkspace(null);
          if (routeSlug) setSlugInvalid(true);
        }
      });
    return () => {
      active = false;
    };
  }, [lookupIdentifier, routeSlug]);

  const setLang = (nextLang) => {
    const valid = nextLang === 'bn' ? 'bn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch (_) {
      // ignore storage restrictions
    }
  };

  const handleClearBuilding = () => {
    setWorkspace(null);
    setSlugInvalid(false);
    if (routeSlug) {
      navigate('/login', { replace: true });
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete('code');
    next.delete('join');
    setSearchParams(next, { replace: true });
  };

  const t = LOGIN_COPY[lang];
  const from = location.state?.from?.pathname || '/dashboard';

  const headingText = workspace?.workspace_name
    ? lang === 'bn'
      ? `${workspace.workspace_name}${t.titleBrandedSuffix}`
      : `${t.titleBrandedPrefix}${workspace.workspace_name}`
    : t.titleDefault;

  const subtitleText = workspace?.workspace_name
    ? lang === 'bn'
      ? `${workspace.workspace_name}${t.subtitleBrandedSuffix}`
      : `${t.subtitleBrandedPrefix}${workspace.workspace_name}.`
    : t.subtitleDefault;

  const registerHref = workspace?.workspace_slug
    ? `/w/${encodeURIComponent(workspace.workspace_slug)}/register`
    : workspace?.join_code
    ? `/register?join=${encodeURIComponent(workspace.join_code)}`
    : '/register';

  const registerLinkLabel = workspace?.workspace_name
    ? lang === 'bn'
      ? `${workspace.workspace_name}${t.residentLinkBrandedSuffix}`
      : `${t.residentLinkBrandedPrefix}${workspace.workspace_name}`
    : t.residentLinkDefault;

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
      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch (_) {
        // ignore storage restrictions
      }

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
    <div
      className={`min-h-screen flex bg-white text-[#0F172A] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Left Architectural Photo Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#081A15] text-white flex-col justify-between p-10 xl:p-12">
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
          className="absolute inset-0 bg-gradient-to-t from-[#061511]/95 via-[#091F19]/65 to-[#061511]/55"
        />

        <div className="relative z-10">
          {routeSlug ? (
            <div className="inline-flex items-center gap-2.5 w-fit">
              <HomeBaseIcon size={32} />
              <span className="text-[19px] font-bold font-display tracking-[-0.02em] text-white">
                HomeBase
              </span>
            </div>
          ) : (
            <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
              <HomeBaseIcon size={32} />
              <span className="text-[19px] font-bold font-display tracking-[-0.02em] text-white">
                HomeBase
              </span>
            </Link>
          )}
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          {workspace?.workspace_name ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold text-white">
                <Building2 className="h-4 w-4 text-[#17CF97]" />
                <span>{workspace.workspace_name}</span>
              </div>
              <p className="text-[22px] xl:text-[24px] font-bold font-display leading-snug text-white">
                {t.workspaceLeftSub}
              </p>
            </div>
          ) : (
            <p className="text-[26px] xl:text-[30px] font-bold font-display tracking-[-0.02em] leading-snug text-white">
              {t.caption}
            </p>
          )}
          <div className="pt-4 border-t border-white/15 text-[12.5px] text-[#B7D0C7]">
            {t.copyright}
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <div className="w-full lg:w-1/2 flex flex-col min-h-screen bg-white">
        {/* Top Utility Row */}
        <header className="px-5 sm:px-8 pt-5 pb-3 flex items-center justify-between lg:justify-end">
          <Link to="/" className="inline-flex lg:hidden items-center gap-2">
            <HomeBaseIcon size={28} />
            <span className="text-[16px] font-bold font-display tracking-[-0.02em] text-[#0B221C]">
              HomeBase
            </span>
          </Link>

          <div
            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[12px] font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-3 py-1 rounded-full transition-all ${
                lang === 'bn'
                  ? 'bg-[#0B221C] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাং
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1 rounded-full transition-all ${
                lang === 'en'
                  ? 'bg-[#0B221C] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Centered Form */}
        <main className="flex-1 flex items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[400px]">
            {slugInvalid && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[12.5px] text-amber-900 space-y-1.5">
                <p>{t.invalidSlugNote}</p>
                <button
                  type="button"
                  onClick={handleClearBuilding}
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  {t.useStandardLogin}
                </button>
              </div>
            )}

            {workspace?.join_code && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-[12px] font-semibold text-[#0B221C]">
                  <Building2 className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>
                    {t.portalBadge} · <span className="font-mono">{workspace.join_code}</span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleClearBuilding}
                  className="text-[12px] font-medium text-slate-500 hover:text-[#0F766E] underline"
                >
                  {t.switchBuilding}
                </button>
              </div>
            )}

            <div className="space-y-2 mb-7">
              <h1 className="text-[28px] font-bold font-display tracking-[-0.025em] text-slate-900">
                {headingText}
              </h1>
              <p className="text-[14px] text-slate-500 leading-relaxed">{subtitleText}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {sessionExpired && !error && (
                <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-amber-50 text-amber-900 border border-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>{t.expired}</span>
                </div>
              )}
              {error && (
                <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-[13px] font-semibold text-slate-700">
                  {t.emailLabel}
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-[13px] font-semibold text-slate-700">
                  {t.passwordLabel}
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={t.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11"
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[12.5px] pt-0.5">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                  />
                  <span>{t.rememberEmail}</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email || '');
                    setResetError('');
                    setResetSuccess('');
                    setForgotOpen(true);
                  }}
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  {t.forgotLink}
                </button>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white font-semibold text-[14px] mt-1 shadow-sm"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {t.signingIn}
                  </>
                ) : (
                  t.signIn
                )}
              </Button>
            </form>

            {/* Smart Resident Handoff Box (Workspace-Branded Only) */}
            {workspace?.workspace_slug && (
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
                <span className="text-slate-600">{t.residentPrompt}</span>
                <Link
                  to={registerHref}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:text-[#0B221C] shrink-0"
                >
                  {registerLinkLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* Collapsible Demo Accounts */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowDemos((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F766E] transition-colors"
              >
                <span>{t.demoToggle}</span>
                {showDemos ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showDemos && (
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const isSelected = email === acc.email;
                    return (
                      <button
                        key={acc.label}
                        type="button"
                        onClick={() => handleSelectDemo(acc)}
                        className={`px-3 py-2 rounded-xl text-left border transition-all ${
                          isSelected
                            ? 'border-[#0F766E] bg-emerald-50/70 text-[#0B221C] shadow-xs'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-[12.5px] font-semibold leading-tight">{acc.label}</div>
                        <div className="text-[10.5px] font-mono text-slate-500 truncate mt-0.5">
                          {acc.email}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Reset Password Modal */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F172A]">
              {t.resetTitle}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4B5563]">
              {t.resetSubtitle}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setResetError('');
              setResetSuccess('');
              const trimmed = resetEmail.trim();
              if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                setResetError('Please enter a valid email address.');
                return;
              }
              setResetLoading(true);
              try {
                const res = await api.post('/auth/forgot-password', { email: trimmed });
                setResetSuccess(res.data?.message || t.resetSuccessFallback);
              } catch (err) {
                setResetError(
                  err.response?.data?.message || 'Unable to send reset link. Please try again.'
                );
              } finally {
                setResetLoading(false);
              }
            }}
            className="space-y-4 mt-2"
          >
            {resetError && (
              <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resetError}</span>
              </div>
            )}

            {resetSuccess ? (
              <div className="flex items-start gap-2.5 p-3.5 text-[13px] rounded-xl bg-emerald-50 text-slate-900 border border-emerald-200/80">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#0F766E]" />
                <span>{resetSuccess}</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-[13px] font-medium text-[#374151]">
                  {t.emailLabel}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] pointer-events-none" />
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder={t.emailPlaceholder}
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="h-11 pl-10 rounded-xl border-[#E5E7EB] bg-white text-[#0F172A] focus:border-[#0E2620]"
                  />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setForgotOpen(false)}
                className="rounded-xl"
              >
                {t.resetCancel}
              </Button>
              {!resetSuccess && (
                <Button
                  type="submit"
                  disabled={resetLoading}
                  className="rounded-xl bg-[#0E2620] hover:bg-[#193B32] text-white"
                >
                  {resetLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      {t.resetSendingBtn}
                    </>
                  ) : (
                    t.resetSendBtn
                  )}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
