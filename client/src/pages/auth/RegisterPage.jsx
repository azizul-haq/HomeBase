import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from 'lucide-react';

const LANG_STORAGE_KEY = 'homebase-public-lang';

const REGISTER_COPY = {
  en: {
    backHome: 'Back to Home',
    caption: 'Move in smoothly — check your rent, meter readings, and receipts online.',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
    joiningPrefix: 'Joining',
    registerSubtitle: 'Create your resident account to access bills, meter readings, and repair updates.',
    nameLabel: 'Full name',
    emailLabel: 'Email address',
    phoneLabel: 'Phone number',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Min 8 characters',
    confirmLabel: 'Confirm password',
    confirmPlaceholder: 'Repeat password',
    creating: 'Creating account...',
    submitTenant: 'Continue to Resident Onboarding',
    alreadyRegisteredPrefix: 'Already registered in ',
    signIn: 'Sign in',
    notFoundTitle: 'Workspace Not Found',
    notFoundDesc:
      'This building link may be incorrect or the workspace is currently inactive. Please check with your landlord or locate your building below.',
    findBuilding: 'Find Your Building',
    gateTitle: 'Join your building',
    gateSubtitle: 'Select whether you are a resident moving in or a property owner setting up a building.',
    residentCardTitle: 'Moving in as a Resident?',
    residentCardDesc: 'Enter the Building Code shared by your landlord or scan the lobby QR code.',
    locatorLabel: 'Building Code or Slug',
    locatorPlaceholder: 'e.g. HB-AZIZUL or subash-villa',
    locatorBtn: 'Continue to Building Registration',
    locatorChecking: 'Checking building...',
    locatorNotFound: 'No active building found for that code or URL slug. Please verify with your landlord.',
    ownerCardBadge: 'Managed Onboarding',
    ownerCardTitle: 'Property Owner setting up a building?',
    ownerCardDesc:
      'Every Property Owner workspace is provisioned by our onboarding team with your building setup, Join QR code, and chosen Half-Yearly or Yearly plan.',
    ownerBullets: [
      'One-time setup & guided onboarding',
      'Isolated workspace with custom Join Code & QR',
      'Half-Yearly & Yearly maintenance plans',
    ],
    requestSetupBtn: 'Request Building Setup',
    viewPricingBtn: 'View Pricing',
    alreadyHave: 'Already have an account?',
  },
  bn: {
    backHome: 'হোমে ফিরে যান',
    caption: 'সহজেই যুক্ত হোন—অনলাইনে ভাড়া, মিটার রিডিং ও অফিশিয়াল রিসিপ্ট দেখুন।',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    joiningPrefix: 'যুক্ত হচ্ছেন:',
    registerSubtitle: 'ভাড়ার বিল, মিটার রিডিং ও মেরামতের আপডেট দেখতে আপনার ভাড়াটিয়া অ্যাকাউন্ট তৈরি করুন।',
    nameLabel: 'পূর্ণ নাম',
    emailLabel: 'ইমেইল ঠিকানা',
    phoneLabel: 'ফোন নম্বর',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'কমপক্ষে ৮ অক্ষর',
    confirmLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    confirmPlaceholder: 'আবার পাসওয়ার্ড লিখুন',
    creating: 'অ্যাকাউন্ট তৈরি হচ্ছে...',
    submitTenant: 'ভাড়াটিয়া অনবোর্ডিং শুরু করুন',
    alreadyRegisteredPrefix: 'আগে থেকেই নিবন্ধিত?',
    signIn: 'সাইন ইন',
    notFoundTitle: 'ওয়ার্কস্পেস পাওয়া যায়নি',
    notFoundDesc:
      'এই ভবনের লিংকটি সঠিক নয় অথবা বর্তমানে নিষ্ক্রিয় রয়েছে। অনুগ্রহ করে বাড়িওয়ালার সাথে যোগাযোগ করুন।',
    findBuilding: 'আপনার ভবন খুঁজুন',
    gateTitle: 'আপনার ভবনে যুক্ত হন',
    gateSubtitle: 'আপনি কি ভাড়াটিয়া হিসেবে যুক্ত হচ্ছেন নাকি নতুন ভবন সেটআপ করতে চান?',
    residentCardTitle: 'ভাড়াটিয়া হিসেবে উঠছেন?',
    residentCardDesc: 'বাড়িওয়ালার দেওয়া ভবন কোড লিখুন অথবা লবির QR কোড স্ক্যান করুন।',
    locatorLabel: 'ভবন কোড বা স্লাগ',
    locatorPlaceholder: 'যেমন: HB-AZIZUL',
    locatorBtn: 'নিবন্ধনে এগিয়ে যান',
    locatorChecking: 'ভবন খোঁজা হচ্ছে...',
    locatorNotFound: 'এই কোড বা স্লাগে কোনো সক্রিয় ভবন পাওয়া যায়নি।',
    ownerCardBadge: 'ম্যানেজড অনবোর্ডিং',
    ownerCardTitle: 'ভবন মালিক হিসেবে সেটআপ করতে চান?',
    ownerCardDesc:
      'প্রতিটি বাড়িওয়ালার ওয়ার্কস্পেস আমাদের অনবোর্ডিং টিম আপনার ভবনের ফ্ল্যাট সংখ্যা ও প্ল্যান অনুযায়ী সেটআপ করে দেয়।',
    ownerBullets: [
      'এককালীন সেটআপ ও গাইডেড অনবোর্ডিং',
      'কাস্টম জয়েন কোড ও QR সহ আলাদা ওয়ার্কস্পেস',
      'ষাণ্মাসিক ও বাৎসরিক রক্ষণাবেক্ষণ প্যাকেজ',
    ],
    requestSetupBtn: 'ভবন সেটআপের অনুরোধ',
    viewPricingBtn: 'প্যাকেজ দেখুন',
    alreadyHave: 'আগে থেকেই অ্যাকাউন্ট আছে?',
  },
};

export default function RegisterPage() {
  const { registerTenant } = useAuth();
  const navigate = useNavigate();
  const { slug: routeSlug } = useParams();
  const [searchParams] = useSearchParams();

  const queryJoin = (searchParams.get('join') || searchParams.get('code') || '').trim();
  const inviteToken = (searchParams.get('token') || '').trim();

  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch (_) {
      return 'en';
    }
  });

  const [workspace, setWorkspace] = useState(null);
  const [slugLoading, setSlugLoading] = useState(Boolean(routeSlug || queryJoin));
  const [slugNotFound, setSlugNotFound] = useState(false);

  // Bare /register Locator Gate state
  const [locatorInput, setLocatorInput] = useState('');
  const [locatorLoading, setLocatorLoading] = useState(false);
  const [locatorError, setLocatorError] = useState('');

  // Tenant-only registration form state (used on /w/:slug/register)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bgFailed, setBgFailed] = useState(false);

  const setLang = (nextLang) => {
    const valid = nextLang === 'bn' ? 'bn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch (_) {
      // ignore storage restrictions
    }
  };

  // Preserve 7-day invite token flow if /register?token=... is visited
  useEffect(() => {
    if (!routeSlug && inviteToken) {
      navigate(`/invite?token=${encodeURIComponent(inviteToken)}`, { replace: true });
    }
  }, [routeSlug, inviteToken, navigate]);

  // Backward-compatible ?join=CODE redirect -> /w/:slug/register
  useEffect(() => {
    let active = true;
    if (routeSlug || !queryJoin) return undefined;

    setSlugLoading(true);
    api
      .get(`/public/workspace/${encodeURIComponent(queryJoin)}`)
      .then((res) => {
        if (!active) return;
        if (res?.data?.workspace_slug) {
          navigate(`/w/${encodeURIComponent(res.data.workspace_slug)}/register`, {
            replace: true,
          });
        } else {
          setSlugLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSlugLoading(false);
          setLocatorInput(queryJoin.toUpperCase());
        }
      });

    return () => {
      active = false;
    };
  }, [routeSlug, queryJoin, navigate]);

  // Resolve :slug on /w/:slug/register
  useEffect(() => {
    let active = true;
    if (!routeSlug) {
      setWorkspace(null);
      setSlugNotFound(false);
      if (!queryJoin) setSlugLoading(false);
      return undefined;
    }

    setSlugLoading(true);
    setSlugNotFound(false);
    api
      .get(`/public/workspace/${encodeURIComponent(routeSlug)}`)
      .then((res) => {
        if (!active) return;
        if (res?.data?.workspace_name) {
          setWorkspace(res.data);
          setSlugNotFound(false);
        } else {
          setWorkspace(null);
          setSlugNotFound(true);
        }
      })
      .catch(() => {
        if (active) {
          setWorkspace(null);
          setSlugNotFound(true);
        }
      })
      .finally(() => {
        if (active) setSlugLoading(false);
      });

    return () => {
      active = false;
    };
  }, [routeSlug, queryJoin]);

  const t = REGISTER_COPY[lang];

  const handleLocatorSubmit = async (e) => {
    e.preventDefault();
    const cleaned = locatorInput.trim();
    if (!cleaned) return;
    setLocatorError('');
    setLocatorLoading(true);
    try {
      const res = await api.get(`/public/workspace/${encodeURIComponent(cleaned)}`);
      if (res?.data?.workspace_slug) {
        navigate(`/w/${encodeURIComponent(res.data.workspace_slug)}/register`);
      } else {
        setLocatorError(t.locatorNotFound);
      }
    } catch (_) {
      setLocatorError(t.locatorNotFound);
    } finally {
      setLocatorLoading(false);
    }
  };

  const handleTenantSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!workspace?.join_code) return;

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

    const cleanJoin = workspace.join_code.trim().toUpperCase();
    setLoading(true);
    try {
      try {
        sessionStorage.setItem('homebase_join_code', cleanJoin);
      } catch (_) {
        // ignore storage errors
      }
      await registerTenant({ name, email, password, phone: phone || undefined });
      navigate(`/portal/onboarding?join=${encodeURIComponent(cleanJoin)}`, { replace: true });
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
      {/* Left Architectural Photo Panel */}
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

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex flex-col min-h-screen bg-white">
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

        <main className="flex-1 flex items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[440px]">
            {slugLoading ? (
              <div className="space-y-4 py-8">
                <div className="h-6 w-40 rounded-full bg-[#E2E8F0] animate-pulse" />
                <div className="h-8 w-64 rounded-lg bg-[#E2E8F0] animate-pulse" />
                <div className="h-11 w-full rounded-lg bg-[#F1F5F9] animate-pulse" />
                <div className="h-11 w-full rounded-lg bg-[#F1F5F9] animate-pulse" />
              </div>
            ) : routeSlug && slugNotFound ? (
              /* Invalid or Suspended Workspace Card */
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 space-y-5 text-center">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                  <Building2 className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h1 className="text-[22px] font-bold text-[#0F172A]">{t.notFoundTitle}</h1>
                  <p className="text-[14px] text-[#475569] leading-relaxed">{t.notFoundDesc}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <Link
                    to="/register"
                    className="flex-1 inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13.5px] font-semibold transition-colors"
                  >
                    {t.findBuilding}
                  </Link>
                  <Link
                    to="/"
                    className="flex-1 inline-flex items-center justify-center h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[13.5px] font-semibold transition-colors"
                  >
                    {t.backHome}
                  </Link>
                </div>
              </div>
            ) : routeSlug && workspace ? (
              /* Workspace-Locked Tenant-Only Registration (/w/:slug/register) */
              <>
                <div className="mb-5 rounded-xl border border-[#147A6E]/25 bg-[#E6F4F1] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-5 w-5 text-[#147A6E] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#147A6E]">
                        {t.joiningPrefix}
                      </div>
                      <div className="text-[15px] font-bold text-[#0F172A] truncate">
                        {workspace.workspace_name}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-white border border-[#147A6E]/25 px-2.5 py-1 font-mono text-[11.5px] font-bold text-[#0F766E]">
                    {workspace.join_code}
                  </span>
                </div>

                <div className="space-y-1.5 mb-6">
                  <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#0F172A]">
                    {lang === 'bn'
                      ? `${workspace.workspace_name}-এ নিবন্ধন করুন`
                      : `Register for ${workspace.workspace_name}`}
                  </h1>
                  <p className="text-[13.5px] text-[#475569]">{t.registerSubtitle}</p>
                </div>

                <form onSubmit={handleTenantSubmit} className="space-y-4">
                  {error && (
                    <div className="flex items-start gap-2 p-3 text-[13px] rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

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

                <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-[#475569]">
                    {lang === 'bn'
                      ? t.alreadyRegisteredPrefix
                      : `${t.alreadyRegisteredPrefix}${workspace.workspace_name}?`}
                  </span>
                  <Link
                    to={`/w/${encodeURIComponent(workspace.workspace_slug)}/login`}
                    className="inline-flex items-center gap-1 font-semibold text-[#147A6E] hover:text-[#0F5E55] shrink-0"
                  >
                    {t.signIn}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              /* Bare /register — 2-Card Workspace Locator Gate */
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[#0F172A]">
                    {t.gateTitle}
                  </h1>
                  <p className="text-[13.5px] text-[#475569]">{t.gateSubtitle}</p>
                </div>

                {/* Card 1: Resident Workspace Locator */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#E6F4F1] text-[#147A6E] flex items-center justify-center shrink-0">
                      <KeyRound className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-bold text-[#0F172A]">
                        {t.residentCardTitle}
                      </h2>
                      <p className="text-[13px] text-[#475569] mt-0.5">{t.residentCardDesc}</p>
                    </div>
                  </div>

                  <form onSubmit={handleLocatorSubmit} className="space-y-3">
                    {locatorError && (
                      <div className="flex items-start gap-2 p-2.5 text-[12.5px] rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{locatorError}</span>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label htmlFor="locator" className="text-[12.5px] font-medium text-[#334155]">
                        {t.locatorLabel}
                      </Label>
                      <Input
                        id="locator"
                        type="text"
                        required
                        placeholder={t.locatorPlaceholder}
                        value={locatorInput}
                        onChange={(e) => setLocatorInput(e.target.value)}
                        className="h-11 rounded-lg border-[#D4DCDF] font-mono text-[#0F172A] focus-visible:ring-[#147A6E] focus:border-[#147A6E]"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={locatorLoading}
                      className="w-full h-11 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold text-[13.5px] gap-2"
                    >
                      {locatorLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t.locatorChecking}
                        </>
                      ) : (
                        <>
                          {t.locatorBtn}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </div>

                {/* Card 2: Property Owner Managed Setup */}
                <div className="rounded-2xl border border-[#147A6E]/25 bg-[#F8FAFC] p-5 sm:p-6 space-y-4">
                  <div className="space-y-1.5">
                    <span className="inline-block rounded-full bg-[#E6F4F1] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#147A6E]">
                      {t.ownerCardBadge}
                    </span>
                    <h2 className="text-[16px] font-bold text-[#0F172A]">{t.ownerCardTitle}</h2>
                    <p className="text-[13px] text-[#475569] leading-relaxed">{t.ownerCardDesc}</p>
                  </div>

                  <ul className="space-y-1.5 text-[12.5px] text-[#334155]">
                    {t.ownerBullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-[#147A6E] shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Link
                      to="/contact"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#122D2D] hover:bg-[#1a3f3f] text-white text-[13px] font-semibold transition-colors"
                    >
                      {t.requestSetupBtn}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to="/pricing"
                      className="inline-flex items-center justify-center h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[13px] font-semibold transition-colors"
                    >
                      {t.viewPricingBtn}
                    </Link>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-[#475569]">{t.alreadyHave}</span>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 font-semibold text-[#147A6E] hover:text-[#0F5E55] shrink-0"
                  >
                    {t.signIn}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
