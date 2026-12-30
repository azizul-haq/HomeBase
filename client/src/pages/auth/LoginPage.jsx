import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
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
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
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
    backHome: 'Back to Home',
    caption: 'One calm workspace for your buildings, rent bills, and residents.',
    workspaceLeftSub: 'Authorized building portal for owners, staff, and residents.',
    copyright: '© 2026 HomeBase · Dhaka',
    portalBadge: 'Building Portal',
    switchBuilding: 'Not your building? Switch',
    invalidSlugNote: 'We could not find an active building for that link. Sign in below or switch buildings.',
    useStandardLogin: 'Use standard sign in',
    titleDefault: 'Sign in to your workspace',
    titleBrandedPrefix: 'Sign in to ',
    subtitleDefault:
      "For Property Owners, Managers, Maintenance Staff & Residents — we'll open your portal automatically.",
    subtitleBrandedPrefix: 'For Owner, Manager, Maintenance & Residents of ',
    expired: 'Your session has expired. Please sign in again.',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    rememberEmail: 'Remember my email',
    forgotLink: 'Forgot password?',
    forgotHelp:
      'Tenants & staff: ask your Building Owner to reset your access. Property Owners: email support@homebase.com.bd',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    residentPrompt: 'New resident moving in?',
    residentLinkDefault: 'Join with Building Code',
    residentLinkBrandedPrefix: 'Register for ',
    demoToggle: 'Reviewer / Live Demo Accounts',
  },
  bn: {
    backHome: 'হোমে ফিরে যান',
    caption: 'ভবন, মাসিক ভাড়া ও ভাড়াটিয়াদের হিসাব—সব এক শান্ত প্ল্যাটফর্মে।',
    workspaceLeftSub: 'ভবন মালিক, স্টাফ ও ভাড়াটিয়াদের জন্য অনুমোদিত পোর্টাল।',
    copyright: '© ২০২৬ HomeBase · ঢাকা',
    portalBadge: 'ভবন পোর্টাল',
    switchBuilding: 'আপনার ভবন নয়? পরিবর্তন করুন',
    invalidSlugNote: 'এই লিংকের জন্য কোনো সক্রিয় ভবন পাওয়া যায়নি। নিচে সাইন ইন করুন।',
    useStandardLogin: 'সাধারণ লগইন ব্যবহার করুন',
    titleDefault: 'আপনার ওয়ার্কস্পেসে সাইন ইন করুন',
    titleBrandedSuffix: '-এ সাইন ইন করুন',
    subtitleDefault:
      'ভবন মালিক, ম্যানেজার, মেইনটেন্যান্স স্টাফ ও ভাড়াটিয়াদের জন্য — স্বয়ংক্রিয়ভাবে আপনার পোর্টাল খুলে যাবে।',
    subtitleBrandedSuffix: '-এর মালিক, ম্যানেজার, স্টাফ ও ভাড়াটিয়াদের জন্য।',
    expired: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার সাইন ইন করুন।',
    emailLabel: 'ইমেইল ঠিকানা',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
    rememberEmail: 'আমার ইমেইল মনে রাখুন',
    forgotLink: 'পাসওয়ার্ড ভুলে গেছেন?',
    forgotHelp:
      'ভাড়াটিয়া ও স্টাফ: আপনার ভবন মালিককে পাসওয়ার্ড রিসেট করতে বলুন। ভবন মালিক: support@homebase.com.bd-এ ইমেইল করুন।',
    signIn: 'সাইন ইন',
    signingIn: 'সাইন ইন হচ্ছে...',
    residentPrompt: 'নতুন ভাড়াটিয়া হিসেবে উঠছেন?',
    residentLinkDefault: 'ভবন কোড দিয়ে যুক্ত হন',
    residentLinkBrandedSuffix: '-এ নিবন্ধন করুন',
    demoToggle: 'রিভিউয়ার / লাইভ ডেমো অ্যাকাউন্ট',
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
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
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
          {workspace?.workspace_name ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold text-white">
                <Building2 className="h-4 w-4 text-[#17CF97]" />
                <span>{workspace.workspace_name}</span>
              </div>
              <p className="text-[20px] xl:text-[22px] font-semibold leading-snug text-white">
                {t.workspaceLeftSub}
              </p>
            </div>
          ) : (
            <p className="text-[24px] xl:text-[28px] font-semibold leading-snug text-white">
              {t.caption}
            </p>
          )}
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
          <div className="w-full max-w-[400px]">
            {slugInvalid && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[12.5px] text-amber-900 space-y-1.5">
                <p>{t.invalidSlugNote}</p>
                <button
                  type="button"
                  onClick={handleClearBuilding}
                  className="font-semibold text-[#147A6E] hover:underline"
                >
                  {t.useStandardLogin}
                </button>
              </div>
            )}

            {workspace?.join_code && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F1] border border-[#147A6E]/25 px-3 py-1 text-[12px] font-semibold text-[#147A6E]">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>
                    {t.portalBadge} · <span className="font-mono">{workspace.join_code}</span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleClearBuilding}
                  className="text-[12px] font-medium text-[#475569] hover:text-[#147A6E] underline"
                >
                  {t.switchBuilding}
                </button>
              </div>
            )}

            <div className="space-y-2 mb-7">
              <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[#0F172A]">
                {headingText}
              </h1>
              <p className="text-[13.5px] text-[#475569] leading-relaxed">{subtitleText}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {sessionExpired && !error && (
                <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>{t.expired}</span>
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
                  className="h-11 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
                />
              </div>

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
                    autoComplete="current-password"
                    className="h-11 pr-10 rounded-lg border-[#D4DCDF] bg-white text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <label className="inline-flex items-center gap-2 text-[#334155] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#147A6E] focus:ring-[#147A6E]"
                  />
                  <span>{t.rememberEmail}</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotHelp((v) => !v)}
                  className="font-medium text-[#147A6E] hover:underline"
                >
                  {t.forgotLink}
                </button>
              </div>

              {showForgotHelp && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[12.5px] text-[#334155] leading-relaxed">
                  {t.forgotHelp}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold text-[14px] mt-1"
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
              <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
                <span className="text-[#475569]">{t.residentPrompt}</span>
                <Link
                  to={registerHref}
                  className="inline-flex items-center gap-1 font-semibold text-[#147A6E] hover:text-[#0F5E55] shrink-0"
                >
                  {registerLinkLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* Collapsible Demo Accounts (Collapsed by Default) */}
            <div className="mt-6 pt-5 border-t border-[#E5EAEB]">
              <button
                type="button"
                onClick={() => setShowDemos((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#147A6E] transition-colors"
              >
                <span>{t.demoToggle}</span>
                {showDemos ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showDemos && (
                <div className="flex flex-wrap gap-2 mt-3">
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
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
