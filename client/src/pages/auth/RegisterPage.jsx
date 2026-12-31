import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
} from 'lucide-react';

const LANG_STORAGE_KEY = 'homebase-public-lang';

const REGISTER_COPY = {
  en: {
    caption: 'Set up your tenant account to view monthly rent, meter units, and receipts online.',
    locationTag: 'Dhaka Housing & Apartments',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
    joiningPrefix: 'Joining',
    registerSubtitle:
      'Create your tenant account to check monthly bills, meter readings, and repair updates.',
    nameLabel: 'Full name',
    emailLabel: 'Email address',
    phoneLabel: 'Phone number',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Min 8 characters',
    confirmLabel: 'Confirm password',
    confirmPlaceholder: 'Repeat password',
    creating: 'Creating account...',
    submitTenant: 'Continue to Tenant Onboarding',
    alreadyRegisteredPrefix: 'Already registered in ',
    signIn: 'Sign in',
    notFoundTitle: 'Building Link Not Found',
    notFoundDesc:
      'This building link may be incorrect or inactive. Please check the join link or QR code with your landlord or caretaker.',
    homeBtn: 'Back to Home',
  },
  bn: {
    caption: 'অনলাইনে মাসিক ভাড়া, বিদ্যুৎ মিটারের হিসাব ও টাকার রসিদ দেখতে অ্যাকাউন্ট তৈরি করুন।',
    locationTag: 'ঢাকার আবাসিক ভবন',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    joiningPrefix: 'যুক্ত হচ্ছেন:',
    registerSubtitle:
      'মাসিক ভাড়ার বিল, মিটার রিডিং ও মেরামতের আপডেট দেখতে আপনার ভাড়াটিয়া অ্যাকাউন্ট তৈরি করুন।',
    nameLabel: 'পূর্ণ নাম',
    emailLabel: 'ইমেইল ঠিকানা',
    phoneLabel: 'মোবাইল নম্বর',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'কমপক্ষে ৮ অক্ষর',
    confirmLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    confirmPlaceholder: 'আবার পাসওয়ার্ড লিখুন',
    creating: 'অ্যাকাউন্ট তৈরি হচ্ছে...',
    submitTenant: 'ভাড়াটিয়া অনবোর্ডিং শুরু করুন',
    alreadyRegisteredPrefix: 'আগে থেকেই নিবন্ধিত?',
    signIn: 'সাইন ইন',
    notFoundTitle: 'ভবনের লিংক পাওয়া যায়নি',
    notFoundDesc:
      'এই ভবনের লিংকটি সঠিক নয় অথবা বর্তমানে নিষ্ক্রিয় আছে। অনুগ্রহ করে বাড়িওয়ালা বা কেয়ারটেকারের কাছ থেকে সঠিক লিংক নিন।',
    homeBtn: 'হোম পেজে যান',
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

  // Tenant-only registration form state (used on /w/:slug/register)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
          navigate('/login', { replace: true });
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

  if (!routeSlug && !queryJoin && !inviteToken) {
    return <Navigate to="/login" replace />;
  }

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
      className={`min-h-screen flex bg-white text-[#0C2522] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Left Crystal-Clear Dhaka Apartment Complex Photo Panel */}
      <aside className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#123B36] text-white flex-col justify-between p-10 xl:p-12">
        {!bgFailed && (
          <img
            src={BD_APARTMENT_IMAGES.dhakaComplex.src}
            alt={BD_APARTMENT_IMAGES.dhakaComplex.alt}
            onError={() => setBgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091E1B]/80 via-transparent to-[#091E1B]/20"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl bg-[#0C2522]/80 backdrop-blur-md border border-white/15 px-3.5 py-2 w-fit hover:bg-[#123B36]/90 transition-colors"
          >
            <HomeBaseIcon size={28} />
            <span className="text-[18px] font-bold font-display tracking-[-0.02em] text-white">
              HomeBase
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C2522]/80 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[12px] font-medium text-[#E4EEEA]">
            <MapPin className="h-3.5 w-3.5 text-[#A9CDB8]" />
            <span>{t.locationTag}</span>
          </span>
        </div>

        <div className="relative z-10 max-w-md rounded-2xl bg-[#0C2522]/85 backdrop-blur-md border border-white/15 p-6 shadow-xl space-y-4">
          {workspace?.workspace_name && (
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-[#A9CDB8]/35 px-3 py-1 text-[12.5px] font-semibold text-white">
              <Building2 className="h-4 w-4 text-[#A9CDB8]" />
              <span>{workspace.workspace_name}</span>
            </div>
          )}
          <p className="text-[21px] xl:text-[23px] font-bold font-display leading-snug text-white">
            {t.caption}
          </p>
          <div className="pt-3.5 border-t border-white/15 text-[12.5px] text-[#C8DFD6]">
            {t.copyright}
          </div>
        </div>
      </aside>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex flex-col min-h-screen bg-white">
        <header className="px-5 sm:px-8 pt-5 pb-3 flex items-center justify-between lg:justify-end">
          <Link to="/" className="inline-flex lg:hidden items-center gap-2">
            <HomeBaseIcon size={28} />
            <span className="text-[16px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
              HomeBase
            </span>
          </Link>

          <div
            className="inline-flex items-center rounded-full border border-[#D8E5DF] bg-[#F7FAF8] p-0.5 text-[12px] font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2.5 py-1 rounded-full transition-all ${
                lang === 'bn'
                  ? 'bg-[#123B36] text-white shadow-sm'
                  : 'text-[#425B57] hover:text-[#123B36]'
              }`}
            >
              বাং
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-full transition-all ${
                lang === 'en'
                  ? 'bg-[#123B36] text-white shadow-sm'
                  : 'text-[#425B57] hover:text-[#123B36]'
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
                <div className="h-6 w-40 rounded-full bg-[#E4EEEA] animate-pulse" />
                <div className="h-8 w-64 rounded-xl bg-[#E4EEEA] animate-pulse" />
                <div className="h-11 w-full rounded-xl bg-[#F2F7F5] animate-pulse" />
                <div className="h-11 w-full rounded-xl bg-[#F2F7F5] animate-pulse" />
              </div>
            ) : routeSlug && slugNotFound ? (
              /* Invalid or Suspended Workspace Card */
              <div className="rounded-2xl border border-[#D8E5DF] bg-[#F7FAF8] p-7 sm:p-8 space-y-5 text-center shadow-card">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                  <Building2 className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h1 className="text-[22px] font-bold font-display text-[#123B36]">
                    {t.notFoundTitle}
                  </h1>
                  <p className="text-[14px] text-[#425B57] leading-relaxed">{t.notFoundDesc}</p>
                </div>
                <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                  <Link
                    to="/login"
                    className="flex-1 inline-flex items-center justify-center h-11 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold transition-colors"
                  >
                    {t.signIn}
                  </Link>
                  <Link
                    to="/"
                    className="flex-1 inline-flex items-center justify-center h-11 px-4 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#E4EEEA] text-[#123B36] text-[13.5px] font-semibold transition-colors"
                  >
                    {t.homeBtn}
                  </Link>
                </div>
              </div>
            ) : routeSlug && workspace ? (
              /* Workspace-Locked Tenant-Only Registration (/w/:slug/register) */
              <>
                <div className="mb-5 rounded-xl border border-[#A9CDB8] bg-[#E4EEEA]/70 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-5 w-5 text-[#3E8E7E] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#3E8E7E]">
                        {t.joiningPrefix}
                      </div>
                      <div className="text-[15px] font-bold text-[#123B36] truncate">
                        {workspace.workspace_name}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-white border border-[#C8DDD3] px-2.5 py-1 font-mono text-[11.5px] font-bold text-[#123B36]">
                    {workspace.join_code}
                  </span>
                </div>

                <div className="space-y-1.5 mb-6">
                  <h1 className="text-[24px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
                    {lang === 'bn'
                      ? `${workspace.workspace_name}-এ নিবন্ধন করুন`
                      : `Register for ${workspace.workspace_name}`}
                  </h1>
                  <p className="text-[13.5px] text-[#425B57]">{t.registerSubtitle}</p>
                </div>

                <form onSubmit={handleTenantSubmit} className="space-y-4">
                  {error && (
                    <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-[13px] font-semibold text-[#2F4844]">
                      {t.nameLabel}
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="e.g. Tanvir Ahmed"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-[13px] font-semibold text-[#2F4844]">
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
                        className="h-11"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-[13px] font-semibold text-[#2F4844]">
                        {t.phoneLabel}
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="01712345678"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="password"
                        className="text-[13px] font-semibold text-[#2F4844]"
                      >
                        {t.passwordLabel}
                      </Label>
                      <Input
                        id="password"
                        type="password"
                        placeholder={t.passwordPlaceholder}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="new-password"
                        className="h-11"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="confirm_password"
                        className="text-[13px] font-semibold text-[#2F4844]"
                      >
                        {t.confirmLabel}
                      </Label>
                      <Input
                        id="confirm_password"
                        type="password"
                        placeholder={t.confirmPlaceholder}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        autoComplete="new-password"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white font-semibold text-[14px]"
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

                <div className="mt-6 rounded-xl border border-[#D8E5DF] bg-[#F7FAF8] px-4 py-3.5 flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-[#425B57]">
                    {lang === 'bn'
                      ? t.alreadyRegisteredPrefix
                      : `${t.alreadyRegisteredPrefix}${workspace.workspace_name}?`}
                  </span>
                  <Link
                    to={`/w/${encodeURIComponent(workspace.workspace_slug)}/login`}
                    className="inline-flex items-center gap-1 font-semibold text-[#3E8E7E] hover:text-[#123B36] shrink-0"
                  >
                    {t.signIn}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
