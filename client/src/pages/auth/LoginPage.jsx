import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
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
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Wrench,
} from 'lucide-react';
import { getDefaultRouteForUser } from '@/lib/utils';

const LANG_STORAGE_KEY = 'homebase-public-lang';
const REMEMBER_EMAIL_KEY = 'homebase-remembered-email';

const DEMO_ACCOUNTS = [
  {
    label: 'Owner',
    email: 'azizul@ams.com',
    password: 'Password123!',
    icon: 'real-estate',
    fallback: Building2,
  },
  {
    label: 'Manager',
    email: 'manager.azizul@ams.com',
    password: 'Password123!',
    icon: 'manager',
    fallback: Briefcase,
  },
  {
    label: 'Maintenance',
    email: 'maint.azizul@ams.com',
    password: 'Password123!',
    icon: 'maintenance',
    fallback: Wrench,
  },
  {
    label: 'Tenant',
    email: 'tanvir.ahmed@ams.com',
    password: 'Password123!',
    icon: 'key',
    fallback: KeyRound,
  },
];

const LOGIN_COPY = {
  en: {
    locationTag: 'Dhaka Residential Apartments',
    caption: 'Keep flat rent, electricity meter bills, and tenant records organized.',
    captionSub:
      'One login portal for building owners, caretakers, maintenance staff, and residents across Bangladesh.',
    highlights: [
      'DESCO, DPDC, Titas gas & WASA billing in one ledger',
      'Printable PDF rent invoices and paid money receipts',
      'Separate role-based access for owners, staff & tenants',
    ],
    workspaceLeftSub: 'Authorized building portal for owners, managers, staff, and tenants.',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
    portalBadge: 'Building Portal',
    switchBuilding: 'Not your building? Switch',
    invalidSlugNote:
      'We could not find an active building for that link. Sign in below or switch buildings.',
    useStandardLogin: 'Use standard sign in',
    titleDefault: 'Sign in',
    titleBrandedPrefix: 'Sign in to ',
    subtitleDefault: 'Enter your email and password to open your account.',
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
    residentPrompt: 'New tenant moving in?',
    residentLinkDefault: 'Join with Building Code',
    residentLinkBrandedPrefix: 'Register for ',
    demoToggle: 'Demo Accounts (1-Click Fill)',
  },
  bn: {
    locationTag: 'ঢাকার আবাসিক অ্যাপার্টমেন্ট',
    caption: 'মাসিক ফ্ল্যাট ভাড়া, মিটার বিল ও ভাড়াটিয়ার হিসাব রাখুন গুছিয়ে।',
    captionSub:
      'ভবন মালিক, কেয়ারটেকার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়াদের জন্য নিরাপদ লগইন পোর্টাল।',
    highlights: [
      'ডেসকো, ডিপিডিসি, তিতাস গ্যাস ও ওয়াসা বিল একসাথে হিসাব',
      'প্রিন্টযোগ্য PDF ভাড়ার বিল ও পরিশোধিত টাকার রসিদ',
      'মালিক, স্টাফ ও ভাড়াটিয়াদের জন্য আলাদা রোল-ভিত্তিক অ্যাক্সেস',
    ],
    workspaceLeftSub: 'ভবন মালিক, ম্যানেজার, স্টাফ ও ভাড়াটিয়াদের জন্য অনুমোদিত পোর্টাল।',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    portalBadge: 'ভবন পোর্টাল',
    switchBuilding: 'আপনার ভবন নয়? পরিবর্তন করুন',
    invalidSlugNote: 'এই লিংকের জন্য কোনো সক্রিয় ভবন পাওয়া যায়নি। নিচে সাইন ইন করুন।',
    useStandardLogin: 'সাধারণ লগইন ব্যবহার করুন',
    titleDefault: 'সাইন ইন',
    titleBrandedSuffix: '-এ সাইন ইন',
    subtitleDefault: 'অ্যাকাউন্টে প্রবেশ করতে আপনার ইমেইল ও পাসওয়ার্ড দিন।',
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
    demoToggle: 'ডেমো অ্যাকাউন্ট (১-ক্লিক)',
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
      className={`relative min-h-screen w-full flex flex-col bg-[#123B36] text-[#0C2522] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Full-Width Crystal-Clear Dhaka Apartment Backdrop */}
      {!bgFailed && (
        <img
          src={BD_APARTMENT_IMAGES.modernLobby.src}
          alt={BD_APARTMENT_IMAGES.modernLobby.alt}
          onError={() => setBgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
      )}
      {/* Directional Forest scrim: crisp high contrast behind left copy while right apartment architecture stays bright */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-r from-[#071916]/95 via-[#0B2622]/80 to-[#0B2622]/20 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-t from-[#071916]/70 via-transparent to-[#071916]/25 pointer-events-none"
      />

      {/* Top Navigation Row (Logo + Language Toggle) */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 flex items-center justify-between gap-4">
        {routeSlug ? (
          <div className="inline-flex items-center gap-2.5 rounded-xl bg-[#0C2522]/80 backdrop-blur-md border border-white/15 px-3.5 py-2">
            <HomeBaseIcon size={28} />
            <span className="text-[18px] font-bold font-display tracking-[-0.02em] text-white">
              HomeBase
            </span>
          </div>
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl bg-[#0C2522]/80 backdrop-blur-md border border-white/15 px-3.5 py-2 hover:bg-[#123B36]/90 transition-colors"
          >
            <HomeBaseIcon size={28} />
            <span className="text-[18px] font-bold font-display tracking-[-0.02em] text-white">
              HomeBase
            </span>
          </Link>
        )}

        <div
          className="inline-flex items-center rounded-full border border-white/20 bg-[#0C2522]/80 backdrop-blur-md p-0.5 text-[12px] font-semibold"
          role="group"
          aria-label="Language switcher"
        >
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`px-3 py-1 rounded-full transition-all ${
              lang === 'bn'
                ? 'bg-[#A9CDB8] text-[#0C2522] shadow-sm'
                : 'text-[#E4EEEA] hover:text-white'
            }`}
          >
            বাং
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-3 py-1 rounded-full transition-all ${
              lang === 'en'
                ? 'bg-[#A9CDB8] text-[#0C2522] shadow-sm'
                : 'text-[#E4EEEA] hover:text-white'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Main Split Content over Full-Width Backdrop */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Side: Brand Story & Highlights */}
          <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-center space-y-6 text-white pr-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0C2522]/80 backdrop-blur-md border border-[#A9CDB8]/40 px-3.5 py-1.5 text-[12px] font-semibold text-[#E4EEEA] w-fit">
              <MapPin className="h-3.5 w-3.5 text-[#A9CDB8]" />
              <span>{workspace?.workspace_name || t.locationTag}</span>
            </div>

            <div className="space-y-3.5 max-w-xl">
              <p className="text-[36px] xl:text-[42px] font-extrabold font-display tracking-[-0.03em] leading-[1.12] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                {workspace?.workspace_name ? t.workspaceLeftSub : t.caption}
              </p>
              {!workspace?.workspace_name && (
                <p className="text-[16px] text-[#EEF6F3] leading-relaxed max-w-lg drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                  {t.captionSub}
                </p>
              )}
            </div>

            <ul className="space-y-3 pt-1 max-w-lg">
              {t.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[14.5px] font-medium text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]"
                >
                  <span className="h-5 w-5 rounded-full bg-[#123B36]/90 border border-[#A9CDB8]/60 text-[#A9CDB8] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-white/25 max-w-md text-[12.5px] text-[#E4EEEA] drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
              {t.copyright}
            </div>
          </div>

          {/* Right Side: Elevated White Login Form Card */}
          <div className="lg:col-span-6 xl:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[440px] rounded-2xl bg-white/95 backdrop-blur-md border border-white/70 shadow-[0_28px_70px_-15px_rgba(9,30,27,0.55)] p-6 sm:p-8">
              {slugInvalid && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[12.5px] text-amber-900 space-y-1.5">
                  <p>{t.invalidSlugNote}</p>
                  <button
                    type="button"
                    onClick={handleClearBuilding}
                    className="font-semibold text-[#123B36] hover:underline"
                  >
                    {t.useStandardLogin}
                  </button>
                </div>
              )}

              {workspace?.join_code && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] px-3 py-1 text-[12px] font-semibold text-[#123B36]">
                    <Building2 className="h-3.5 w-3.5 text-[#3E8E7E]" />
                    <span>
                      {t.portalBadge} · <span className="font-mono">{workspace.join_code}</span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleClearBuilding}
                    className="text-[12px] font-medium text-[#5F7B75] hover:text-[#123B36] underline"
                  >
                    {t.switchBuilding}
                  </button>
                </div>
              )}

              <div className="space-y-1.5 mb-6">
                <h1 className="text-[26px] font-bold font-display tracking-[-0.025em] text-[#123B36]">
                  {headingText}
                </h1>
                <p className="text-[14px] text-[#425B57] leading-relaxed">{subtitleText}</p>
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
                  <Label htmlFor="email" className="text-[13px] font-semibold text-[#2F4844]">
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
                    className="h-11 bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-[13px] font-semibold text-[#2F4844]">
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
                    className="h-11 bg-white"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[12.5px] pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[#425B57] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="h-4 w-4 rounded border-[#C8DDD3] text-[#123B36] focus:ring-[#3E8E7E]"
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
                    className="font-semibold text-[#3E8E7E] hover:text-[#123B36] hover:underline"
                  >
                    {t.forgotLink}
                  </button>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white font-semibold text-[14px] mt-1 shadow-sm"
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
                <div className="mt-5 rounded-xl border border-[#D8E5DF] bg-[#F7FAF8] px-4 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-[#425B57]">{t.residentPrompt}</span>
                  <Link
                    to={registerHref}
                    className="inline-flex items-center gap-1 font-semibold text-[#3E8E7E] hover:text-[#123B36] shrink-0"
                  >
                    {registerLinkLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              {/* Collapsible Demo Accounts with Icons8 Fluency */}
              <div className="mt-5 pt-4 border-t border-[#D8E5DF]">
                <button
                  type="button"
                  onClick={() => setShowDemos((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#425B57] hover:text-[#123B36] transition-colors"
                >
                  <span>{t.demoToggle}</span>
                  {showDemos ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                {showDemos && (
                  <div className="grid grid-cols-2 gap-2.5 mt-3">
                    {DEMO_ACCOUNTS.map((acc) => {
                      const isSelected = email === acc.email;
                      return (
                        <button
                          key={acc.label}
                          type="button"
                          onClick={() => handleSelectDemo(acc)}
                          className={`px-3 py-2.5 rounded-xl text-left border transition-all flex items-center gap-2.5 ${
                            isSelected
                              ? 'border-[#3E8E7E] bg-[#E4EEEA] text-[#123B36] shadow-sm'
                              : 'border-[#D8E5DF] bg-white text-[#123B36] hover:border-[#A9CDB8] hover:bg-[#F7FAF8]'
                          }`}
                        >
                          <div className="h-8 w-8 rounded-lg bg-[#E4EEEA] border border-[#C8DDD3] flex items-center justify-center shrink-0">
                            <Icons8Icon
                              name={acc.icon}
                              size={20}
                              fallback={acc.fallback}
                              fallbackClassName="h-4 w-4 text-[#123B36]"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold leading-tight">
                              {acc.label}
                            </div>
                            <div className="text-[10.5px] font-mono text-[#5F7B75] truncate mt-0.5">
                              {acc.email}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Footer Caption */}
      <footer className="relative z-10 lg:hidden px-4 pb-5 text-center text-[12px] text-[#E4EEEA]">
        {t.copyright}
      </footer>

      {/* Reset Password Modal */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md rounded-2xl border border-[#D8E5DF] bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#123B36]">
              {t.resetTitle}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#425B57]">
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
              <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resetError}</span>
              </div>
            )}

            {resetSuccess ? (
              <div className="flex items-start gap-2.5 p-3.5 text-[13px] rounded-xl bg-[#E4EEEA] text-[#123B36] border border-[#A9CDB8]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#3E8E7E]" />
                <span>{resetSuccess}</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-[13px] font-medium text-[#2F4844]">
                  {t.emailLabel}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F7B75] pointer-events-none" />
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder={t.emailPlaceholder}
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="h-11 pl-10 rounded-xl"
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
                  className="rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white"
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
