import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getDefaultRouteForUser } from '@/lib/utils';
import { ArrowRight, Building2, Check, KeyRound, Smartphone } from 'lucide-react';

const HERO_SKYLINE_IMAGE = '/images/hero-dhaka-skyline.jpg';
const OWNER_IMAGE = '/images/hero-apartment-bg.jpg';
const RESIDENT_IMAGE = '/images/digital-billing-hero.jpg';

const COPY = {
  en: {
    heroPill: 'Built for Bangladesh Apartment Owners',
    heroTitle: 'Manage your buildings and rent without paper.',
    heroSub:
      'Monthly rent & electricity meter billing, official PDF receipts, resident self-service, and staff tracking — all in one calm platform.',
    heroPrimary: 'Request Setup',
    heroSecondary: 'Explore Features',
    openWorkspace: 'Open Workspace',
    heroChecks: [
      'Half-Yearly & Yearly plans',
      'Official PDF invoices & receipts',
      'Dedicated Tenant Portal',
    ],
    snapshot: {
      title: 'Subash Villa',
      period: 'Dec 2026',
      badge: 'Active',
      rows: [
        { label: 'Flat Occupancy', value: '18 / 20 Flats Occupied' },
        { label: 'Monthly Bills Generated', value: '100%' },
        { label: 'Maintenance & Alerts', value: '3 Active Work Orders · 0 Overdue' },
      ],
    },
    howItWorksTitle: 'How HomeBase works',
    howItWorksSub: 'Get your building up and running in three simple steps.',
    steps: [
      {
        num: '01',
        title: 'Add Buildings & Flats',
        desc: 'Set up your floors, flat numbers, monthly rent, and tenant details once.',
      },
      {
        num: '02',
        title: 'Enter Meters & Generate Bills',
        desc: 'Record electricity or gas readings and create clear monthly invoices together.',
      },
      {
        num: '03',
        title: 'Collect Rent & Share PDF Receipts',
        desc: 'Record cash, bKash, Nagad, or bank payments and share official PDF receipts.',
      },
    ],
    ownerRow: {
      heading: 'For Property Owners',
      title: 'Everything about your flats, rent, and expenses at a glance.',
      bullets: [
        'Send clear monthly bills and official PDF receipts in seconds',
        'Track repair tickets, technician contacts, and building expenses',
        'See occupied vs. vacant flats and pending dues across every building',
      ],
      cta: 'Explore all features',
    },
    residentRow: {
      heading: 'For Residents',
      title: 'A simple portal for tenants to check bills and request repairs.',
      bullets: [
        'View active lease terms, security deposits, and monthly meter units',
        'Download rent invoices and money receipts anytime on mobile',
        'Join your building in minutes with a private code or QR',
      ],
      cta: 'Join with Building Code',
    },
    pricingBannerTitle: 'Simple, transparent setup and maintenance plans',
    pricingBannerSub: 'Half-Yearly and Yearly plans tailored for Dhaka and Bangladesh buildings.',
    pricingBannerBtn: 'View Plans & Pricing',
    demo: {
      title: 'Try the Live Demo',
      sub: 'Explore all four workspaces with pre-seeded Dhaka flats and bills.',
      joinLabel: 'Resident Join Code:',
      cta: 'Open Demo Sign-In',
      roles: [
        { role: 'Owner', email: 'owner@homebase.local' },
        { role: 'Manager', email: 'manager@homebase.local' },
        { role: 'Maintenance', email: 'maintenance@homebase.local' },
        { role: 'Tenant', email: 'tenant@homebase.local' },
      ],
    },
  },
  bn: {
    heroPill: 'বাংলাদেশের আবাসিক ভবনের জন্য তৈরি',
    heroTitle: 'কাগজের খাতা ছাড়াই বাড়িভাড়া ও হিসাব সামলান।',
    heroSub:
      'মাসিক ভাড়া ও বিদ্যুৎ মিটারের বিল, অফিসিয়াল PDF রসিদ, ভাড়াটিয়া পোর্টাল এবং স্টাফ পরিচালনা — সব এক জায়গায়।',
    heroPrimary: 'সেটআপ অনুরোধ',
    heroSecondary: 'সুবিধাসমূহ দেখুন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    heroChecks: [
      'ষাণ্মাসিক ও বাৎসরিক প্যাকেজ',
      'অফিসিয়াল PDF ইনভয়েস ও রসিদ',
      'আলাদা ভাড়াটিয়া পোর্টাল',
    ],
    snapshot: {
      title: 'সুবাস ভিলা',
      period: 'ডিসেম্বর ২০২৬',
      badge: 'সচল',
      rows: [
        { label: 'ফ্ল্যাট অবস্থা', value: '১৮ / ২০টি ফ্ল্যাট ভাড়া' },
        { label: 'মাসিক বিল তৈরি', value: '১০০%' },
        { label: 'মেরামত ও সতর্কতা', value: '৩টি চলমান কাজ · ০ বকেয়া অ্যালার্ট' },
      ],
    },
    howItWorksTitle: 'HomeBase কীভাবে কাজ করে',
    howItWorksSub: 'মাত্র তিনটি সহজ ধাপে আপনার ভবন পরিচালনা শুরু করুন।',
    steps: [
      {
        num: '০১',
        title: 'ভবন ও ফ্ল্যাট যোগ করুন',
        desc: 'একবার ফ্লোর, ফ্ল্যাট নম্বর, মাসিক ভাড়া ও ভাড়াটিয়ার তথ্য যুক্ত করুন।',
      },
      {
        num: '০২',
        title: 'মিটার রিডিং ও বিল তৈরি',
        desc: 'বিদ্যুৎ বা গ্যাসের রিডিং দিয়ে একসাথে সবার মাসিক বিল তৈরি করুন।',
      },
      {
        num: '০৩',
        title: 'ভাড়া আদায় ও PDF রসিদ',
        desc: 'নগদ, বিকাশ, নগদ বা ব্যাংক পেমেন্ট লিখে রাখুন এবং অফিসিয়াল PDF রসিদ দিন।',
      },
    ],
    ownerRow: {
      heading: 'ভবন মালিকদের জন্য',
      title: 'আপনার সব ফ্ল্যাট, ভাড়া ও খরচের হিসাব এক নজরে।',
      bullets: [
        'কয়েক সেকেন্ডে মাসিক বিল ও অফিসিয়াল PDF রসিদ তৈরি করুন',
        'মেরামতের কাজ, মিস্ত্রির নম্বর ও ভবনের দৈনন্দিন খরচ হিসাব রাখুন',
        'কোন ফ্ল্যাট ভাড়া আছে বা খালি আছে ও কত টাকা বকেয়া তা সহজেই দেখুন',
      ],
      cta: 'সব সুবিধাসমূহ দেখুন',
    },
    residentRow: {
      heading: 'ভাড়াটিয়াদের জন্য',
      title: 'বিল দেখা ও মেরামতের অনুরোধ করার সহজ পোর্টাল।',
      bullets: [
        'চুক্তির শর্ত, জামানতের হিসাব ও প্রতি মাসের মিটার ইউনিট দেখুন',
        'মোবাইল থেকেই মাসিক ভাড়ার ইনভয়েস ও রসিদ ডাউনলোড করুন',
        'ভবনের কোড বা QR দিয়ে কয়েক মিনিটেই যুক্ত হন',
      ],
      cta: 'ভবন কোড দিয়ে যুক্ত হন',
    },
    pricingBannerTitle: 'সহজ ও স্বচ্ছ সেটআপ ও রক্ষণাবেক্ষণ প্যাকেজ',
    pricingBannerSub: 'ঢাকা ও বাংলাদেশের আবাসিক ভবনের উপযোগী ষাণ্মাসিক ও বাৎসরিক প্যাকেজ।',
    pricingBannerBtn: 'প্যাকেজ ও মূল্য দেখুন',
    demo: {
      title: 'লাইভ ডেমো দেখুন',
      sub: 'আগে থেকে তৈরি ঢাকার ফ্ল্যাট ও বিলের ডেমো অ্যাকাউন্টে লগইন করে পরীক্ষা করুন।',
      joinLabel: 'ভাড়াটিয়া জয়েন কোড:',
      cta: 'ডেমো লগইন খুলুন',
      roles: [
        { role: 'মালিক (Owner)', email: 'owner@homebase.local' },
        { role: 'ম্যানেজার (Manager)', email: 'manager@homebase.local' },
        { role: 'স্টাফ (Staff)', email: 'maintenance@homebase.local' },
        { role: 'ভাড়াটিয়া (Tenant)', email: 'tenant@homebase.local' },
      ],
    },
  },
};

export default function LandingPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const { user, isAuthenticated } = useAuth();
  const [failedImages, setFailedImages] = useState({});

  const t = COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

  const markImageFailed = (key) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <>
      {/* 1. Full-Bleed Architectural Hero */}
      <section className="relative overflow-hidden bg-[#071813] min-h-[580px] lg:min-h-[650px] flex items-center py-16 lg:py-24">
        <img
          src={HERO_SKYLINE_IMAGE}
          alt="Dhaka twilight residential apartment skyline"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
        {/* Stronger layered directional scrim for crisp readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#061511]/95 via-[#091F19]/86 to-[#091F19]/60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#061511]/85 via-transparent to-[#061511]/45"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#17CF97]">
              {t.heroPill}
            </p>

            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[52px] font-extrabold font-display text-white tracking-[-0.03em] leading-[1.08]">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-[16px] sm:text-[17.5px] text-[#DCECE6] max-w-xl leading-relaxed">
              {t.heroSub}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-[#17CF97] hover:bg-[#14BA87] text-[#061712] font-bold px-6 py-3.5 rounded-xl shadow-[0_10px_28px_-6px_rgba(23,207,151,0.45)] transition-all active:scale-[0.99] text-[14.5px]"
              >
                {t.heroPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? workspaceRoute : '/features'}
                className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-sm font-semibold px-6 py-3.5 rounded-xl transition-all active:scale-[0.99] text-[14.5px]"
              >
                {isAuthenticated ? t.openWorkspace : t.heroSecondary}
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap gap-x-6 gap-y-2.5 text-[13.5px] text-[#CBE0D9]">
              {t.heroChecks.map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-[#17CF97]/20 text-[#17CF97] flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Frosted-Glass Building Snapshot */}
          <div className="lg:col-span-5 hidden lg:block">
            <div className="bg-[#091D18]/80 backdrop-blur-xl border border-white/15 rounded-2xl p-6 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] space-y-5">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#17CF97]/15 border border-[#17CF97]/30 flex items-center justify-center text-[#17CF97]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[16px] font-bold font-display text-white leading-tight">
                      {t.snapshot.title}
                    </div>
                    <div className="text-[12.5px] text-[#A8C6BC] mt-0.5">{t.snapshot.period}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#17CF97]/15 border border-[#17CF97]/35 px-2.5 py-1 text-[11.5px] font-semibold text-[#6EE7B7]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#17CF97]" />
                  {t.snapshot.badge}
                </span>
              </div>

              <div className="space-y-3">
                {t.snapshot.rows.map((row, idx) => (
                  <div
                    key={row.label}
                    className="rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12.5px] text-[#B7D0C7]">{row.label}</span>
                      <span className="text-[13.5px] font-semibold text-white tabular-nums text-right">
                        {row.value}
                      </span>
                    </div>
                    {idx === 0 && (
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-[90%] rounded-full bg-gradient-to-r from-[#17CF97] to-[#6EE7B7]" />
                      </div>
                    )}
                    {idx === 1 && (
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-full rounded-full bg-[#17CF97]" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3-Step "How HomeBase Works" Strip */}
      <section className="bg-[#F8FAFC] border-b border-slate-200/80 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-xl space-y-2.5">
            <h2 className="text-[26px] sm:text-[32px] font-bold font-display text-slate-900 tracking-[-0.02em]">
              {t.howItWorksTitle}
            </h2>
            <p className="text-[15.5px] text-slate-600 leading-relaxed">{t.howItWorksSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.steps.map((step) => (
              <div
                key={step.num}
                className="group rounded-2xl bg-white border border-slate-200/80 p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_-2px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_-8px_rgba(11,34,28,0.1)] hover:border-emerald-200 transition-all duration-200 space-y-3.5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 text-[13px] font-bold tracking-wider text-[#0F766E] group-hover:bg-[#0B221C] group-hover:text-[#17CF97] group-hover:border-[#0B221C] transition-colors">
                  {step.num}
                </span>
                <h3 className="text-[17.5px] font-bold font-display text-slate-900 tracking-[-0.01em]">
                  {step.title}
                </h3>
                <p className="text-[14px] text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Alternating Photo Highlights + Pricing CTA Banner */}
      <section className="bg-white py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-24">
          {/* Row 1: For Property Owners */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden bg-[#0B221C] border border-slate-200/90 shadow-[0_16px_40px_-14px_rgba(11,34,28,0.18)] aspect-[4/3]">
                {failedImages.ownerRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#CBE0D9]">
                    <Building2 className="h-10 w-10 text-[#17CF97]" />
                  </div>
                ) : (
                  <img
                    src={OWNER_IMAGE}
                    alt="Modern residential apartment building entrance in Dhaka"
                    loading="lazy"
                    onError={() => markImageFailed('ownerRow')}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#0F766E]">
                {t.ownerRow.heading}
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-slate-900 tracking-[-0.02em] leading-[1.18]">
                {t.ownerRow.title}
              </h2>
              <ul className="space-y-3.5 pt-1">
                {t.ownerRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-slate-700 leading-relaxed">
                    <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#0F766E] hover:text-[#0B221C] transition-colors group"
                >
                  {t.ownerRow.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: For Residents */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-6 lg:order-2">
              <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/90 shadow-[0_16px_40px_-14px_rgba(11,34,28,0.16)] aspect-[4/3]">
                {failedImages.residentRow ? (
                  <div className="w-full h-full flex items-center justify-center bg-[#0B221C] text-[#CBE0D9]">
                    <Smartphone className="h-10 w-10 text-[#17CF97]" />
                  </div>
                ) : (
                  <img
                    src={RESIDENT_IMAGE}
                    alt="Digital billing and resident portal replacing paper registers"
                    loading="lazy"
                    onError={() => markImageFailed('residentRow')}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 lg:order-1 space-y-5">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#0F766E]">
                {t.residentRow.heading}
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-slate-900 tracking-[-0.02em] leading-[1.18]">
                {t.residentRow.title}
              </h2>
              <ul className="space-y-3.5 pt-1">
                {t.residentRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-slate-700 leading-relaxed">
                    <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/w/md-azizul-haques-workspace/register"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-900 text-[14px] font-semibold shadow-sm transition-all"
                >
                  <KeyRound className="h-4 w-4 text-[#0F766E]" />
                  {t.residentRow.cta}
                </Link>
              </div>
            </div>
          </div>

          {/* Executive Forest CTA Banner linking to /pricing */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B221C] via-[#0F2F27] to-[#133D32] text-white p-8 sm:p-11 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_20px_50px_-15px_rgba(11,34,28,0.35)]">
            <div className="space-y-2.5 max-w-xl relative z-10">
              <h2 className="text-[24px] sm:text-[28px] font-bold font-display tracking-[-0.02em] leading-snug">
                {t.pricingBannerTitle}
              </h2>
              <p className="text-[15px] text-[#CBE0D9] leading-relaxed">{t.pricingBannerSub}</p>
            </div>
            <Link
              to="/pricing"
              className="relative z-10 shrink-0 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#17CF97] hover:bg-[#14BA87] text-[#061712] text-[14px] font-bold shadow-md transition-all active:scale-[0.99]"
            >
              {t.pricingBannerBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Interactive Live Demo Strip */}
      <section className="bg-[#F8FAFC] border-t border-slate-200/80 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-9 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 flex-1 min-w-0">
              <div className="space-y-1.5">
                <h2 className="text-[23px] font-bold font-display text-slate-900 tracking-[-0.02em]">
                  {t.demo.title}
                </h2>
                <p className="text-[14.5px] text-slate-600">{t.demo.sub}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {t.demo.roles.map((r) => (
                  <div
                    key={r.email}
                    className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4"
                  >
                    <span className="text-[13px] font-semibold text-slate-900 shrink-0">
                      {r.role}
                    </span>
                    <span className="font-mono text-[12px] text-slate-600 truncate">
                      {r.email}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[13px] text-slate-600 flex items-center gap-2">
                <span>{t.demo.joinLabel}</span>
                <span className="inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 font-mono text-[12.5px] font-bold text-[#0F766E]">
                  HB-AZIZUL
                </span>
              </p>
            </div>
            <div className="shrink-0">
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white text-[14px] font-semibold shadow-sm transition-all active:scale-[0.99]"
              >
                {t.demo.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
