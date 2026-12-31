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
      {/* 1. Full-Bleed Bariseba-Style Dark Architectural Hero */}
      <section className="relative overflow-hidden bg-[#091818] min-h-[560px] lg:min-h-[620px] flex items-center py-16 lg:py-20">
        <img
          src={HERO_SKYLINE_IMAGE}
          alt="Dhaka twilight residential apartment skyline"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091818]/92 via-[#0E2222]/75 to-[#0E2222]/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091818]/70 via-transparent to-[#091818]/30"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-[12px] font-semibold text-[#D9F99D]">
              {t.heroPill}
            </span>

            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-tight leading-[1.12]">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#D8ECEA] max-w-xl leading-relaxed">
              {t.heroSub}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-[#0E2620] hover:bg-[#193B32] text-white border border-white/25 font-bold px-6 py-3.5 rounded-xl shadow-lg transition-colors text-[14.5px]"
              >
                {t.heroPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? workspaceRoute : '/features'}
                className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-sm font-semibold px-6 py-3.5 rounded-xl transition-colors text-[14.5px]"
              >
                {isAuthenticated ? t.openWorkspace : t.heroSecondary}
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#D1E5E4]">
              {t.heroChecks.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#D9F99D] shrink-0" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Sleek Dark Frosted-Glass Building Snapshot */}
          <div className="lg:col-span-5 hidden lg:block">
            <div className="bg-[#0E2620]/65 backdrop-blur-md border border-white/15 rounded-2xl p-6 text-white shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#D9F99D]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[16px] font-bold text-white">{t.snapshot.title}</div>
                    <div className="text-[12.5px] text-[#D1E5E4]">{t.snapshot.period}</div>
                  </div>
                </div>
                <span className="rounded-full bg-[#17CF97]/20 border border-[#17CF97]/40 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#D9F99D]">
                  {t.snapshot.badge}
                </span>
              </div>

              <div className="space-y-3.5">
                {t.snapshot.rows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <span className="text-[13px] text-[#D1E5E4]">{row.label}</span>
                    <span className="text-[13.5px] font-semibold text-white text-right">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Simple 3-Step "How HomeBase Works" Strip */}
      <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A] tracking-tight">
              {t.howItWorksTitle}
            </h2>
            <p className="text-[15px] text-[#475569]">{t.howItWorksSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.steps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-2.5"
              >
                <span className="inline-block text-[12px] font-bold tracking-wider text-[#0F766E]">
                  {step.num}
                </span>
                <h3 className="text-[17px] font-semibold text-[#0F172A]">{step.title}</h3>
                <p className="text-[14px] text-[#475569] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. 2 Clean Alternating Photo Highlights + Pricing CTA Banner */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20 lg:space-y-24">
          {/* Row 1: For Property Owners */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden bg-[#0E2620] border border-[#E5E7EB] aspect-[4/3]">
                {failedImages.ownerRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#D1E5E4]">
                    <Building2 className="h-10 w-10 text-[#D9F99D]" />
                  </div>
                ) : (
                  <img
                    src={OWNER_IMAGE}
                    alt="Modern residential apartment building entrance in Dhaka"
                    loading="lazy"
                    onError={() => markImageFailed('ownerRow')}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[13px] font-semibold text-[#0F766E]">{t.ownerRow.heading}</p>
              <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0F172A] leading-snug">
                {t.ownerRow.title}
              </h2>
              <ul className="space-y-3 pt-1">
                {t.ownerRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-[#334155]">
                    <Check className="h-5 w-5 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#0F766E] hover:text-[#0E2620] transition-colors"
                >
                  {t.ownerRow.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: For Residents */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 lg:order-2">
              <div className="rounded-2xl overflow-hidden bg-white border border-[#E5E7EB] aspect-[4/3]">
                {failedImages.residentRow ? (
                  <div className="w-full h-full flex items-center justify-center bg-[#0E2620] text-[#D1E5E4]">
                    <Smartphone className="h-10 w-10 text-[#D9F99D]" />
                  </div>
                ) : (
                  <img
                    src={RESIDENT_IMAGE}
                    alt="Digital billing and resident portal replacing paper registers"
                    loading="lazy"
                    onError={() => markImageFailed('residentRow')}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 lg:order-1 space-y-5">
              <p className="text-[13px] font-semibold text-[#0F766E]">{t.residentRow.heading}</p>
              <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0F172A] leading-snug">
                {t.residentRow.title}
              </h2>
              <ul className="space-y-3 pt-1">
                {t.residentRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-[#334155]">
                    <Check className="h-5 w-5 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/w/md-azizul-haques-workspace/register"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[13.5px] font-semibold transition-colors"
                >
                  <KeyRound className="h-4 w-4 text-[#0F766E]" />
                  {t.residentRow.cta}
                </Link>
              </div>
            </div>
          </div>

          {/* Dark Executive Teal CTA Banner linking to /pricing */}
          <div className="rounded-2xl bg-[#0E2620] text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-[22px] sm:text-[26px] font-bold leading-snug">
                {t.pricingBannerTitle}
              </h2>
              <p className="text-[14.5px] text-[#D1E5E4]">{t.pricingBannerSub}</p>
            </div>
            <Link
              to="/pricing"
              className="shrink-0 inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14px] font-semibold transition-colors"
            >
              {t.pricingBannerBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Compact Live Demo Strip */}
      <section className="bg-[#F8FAFC] border-t border-[#E5E7EB] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-[22px] font-bold text-[#0F172A]">{t.demo.title}</h2>
              <p className="text-[14.5px] text-[#475569]">{t.demo.sub}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[13px]">
                {t.demo.roles.map((r) => (
                  <div
                    key={r.email}
                    className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-[#0F172A]">{r.role}</span>
                    <span className="font-mono text-[12px] text-[#334155] truncate">{r.email}</span>
                  </div>
                ))}
              </div>
              <p className="text-[13px] text-[#334155]">
                {t.demo.joinLabel}{' '}
                <span className="font-mono font-semibold text-[#0F766E]">HB-AZIZUL</span>
              </p>
            </div>
            <div className="shrink-0">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#0E2620] hover:bg-[#173B32] text-white text-[14px] font-semibold transition-colors"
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
