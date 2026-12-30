import React, { useState, useEffect, useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getDefaultRouteForUser } from '@/lib/utils';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Smartphone,
} from 'lucide-react';

const HERO_BG_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1920&q=90';

const HERO_SLIDES = [
  {
    id: 'dhaka-apartment-1',
    image: '/images/dhaka-hero-apartments.jpg',
    alt: 'Residential apartment buildings in Dhaka, Bangladesh',
    captionEn: 'Built for Bangladesh residential apartments',
    captionBn: 'বাংলাদেশের আধুনিক আবাসিক ভবনের জন্য তৈরি',
  },
  {
    id: 'dhaka-apartment-2',
    image: '/images/dhaka-building-2.webp',
    alt: 'Multi-storey residential apartment building in Bangladesh',
    captionEn: 'Manage multiple buildings & flats effortlessly',
    captionBn: 'একাধিক ভবন ও ফ্ল্যাট পরিচালনা করুন সহজেই',
  },
  {
    id: 'excel-automation',
    image: '/images/digital-billing-hero.jpg',
    alt: 'Digital building and billing workspace replacing paper registers',
    captionEn: 'Replace paper registers & Excel with 1-click billing',
    captionBn: 'কাগজের খাতা ও এক্সেল বাদ দিয়ে ১-ক্লিকে মাসিক বিল',
  },
  {
    id: 'resident-living',
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Bright modern apartment living room',
    captionEn: 'Transparent rent & receipt portal for every flat',
    captionBn: 'প্রতিটি ফ্ল্যাটের ভাড়াটিয়ার জন্য পরিষ্কার পোর্টাল',
  },
];

const OWNER_IMAGE = '/images/dhaka-building-3.webp';
const RESIDENT_IMAGE =
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80';

const COPY = {
  en: {
    heroTitle: 'Manage your buildings and rent without paper.',
    heroSub:
      'Keep flat rent, gas and electricity bills, tenant records, and repair requests organized in one calm place.',
    heroPrimary: 'Request Setup',
    heroSecondary: 'Explore Features',
    openWorkspace: 'Open Workspace',
    heroTrust: 'Built for residential building owners across Bangladesh',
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
    heroTitle: 'কাগজের খাতা ছাড়াই বাড়িভাড়া ও হিসাব সামলান।',
    heroSub:
      'ফ্ল্যাট ভাড়া, গ্যাস-পানি-বিদ্যুৎ বিল, ভাড়াটিয়ার তথ্য এবং মেরামতের কাজ এক জায়গায় গুছিয়ে রাখুন।',
    heroPrimary: 'সেটআপ অনুরোধ',
    heroSecondary: 'সুবিধাসমূহ দেখুন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    heroTrust: 'বাংলাদেশের আবাসিক ভবন মালিকদের জন্য তৈরি',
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

  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [failedImages, setFailedImages] = useState({});
  const touchStartX = useRef(null);

  useEffect(() => {
    if (sliderPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [sliderPaused]);

  const t = COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

  const markImageFailed = (key) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const goPrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNextSlide();
      else goPrevSlide();
    }
    touchStartX.current = null;
  };

  return (
    <>
      {/* 1. Split Hero with Crisp High-Res Apartment Background & Dark Executive Teal Scrim */}
      <section className="relative overflow-hidden bg-[#0E2222] py-14 lg:py-24">
        <img
          src={HERO_BG_IMAGE}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1F1F]/88 via-[#0E2222]/60 to-[#0E2222]/25"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-[34px] sm:text-[42px] lg:text-[46px] font-bold tracking-tight text-white drop-shadow-sm leading-[1.15]">
              {t.heroTitle}
            </h1>
            <p className="text-[16px] sm:text-[17px] text-[#E6F4F1] leading-relaxed max-w-lg">
              {t.heroSub}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#17CF97] hover:bg-[#14b886] text-[#0B1F1F] text-[14.5px] font-semibold transition-colors"
              >
                {t.heroPrimary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? workspaceRoute : '/features'}
                className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white text-[14.5px] font-semibold transition-colors"
              >
                {isAuthenticated ? t.openWorkspace : t.heroSecondary}
              </Link>
            </div>
            <p className="text-[13px] text-[#D1E5E4] pt-1">{t.heroTrust}</p>
          </div>

          <div className="lg:col-span-6">
            <div
              className="group relative rounded-2xl overflow-hidden bg-[#122D2D] ring-1 ring-white/25 shadow-2xl aspect-[4/3] sm:aspect-[16/11] select-none"
              onMouseEnter={() => setSliderPaused(true)}
              onMouseLeave={() => setSliderPaused(false)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlide;
                const isFailed = failedImages[slide.id];
                return (
                  <div
                    key={slide.id}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                      isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    {isFailed ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-[#122D2D] text-[#D1E5E4] p-6 text-center gap-2">
                        <Building2 className="h-10 w-10 text-[#17CF97]" />
                        <span className="text-[14px] font-medium">
                          {lang === 'bn' ? slide.captionBn : slide.captionEn}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={slide.image}
                        alt={slide.alt}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        onError={() => markImageFailed(slide.id)}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/45 to-transparent pt-14 pb-10 px-5">
                      <p className="text-[14px] sm:text-[15px] font-medium text-white">
                        {lang === 'bn' ? slide.captionBn : slide.captionEn}
                      </p>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={goPrevSlide}
                aria-label="Previous slide"
                className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNextSlide}
                aria-label="Next slide"
                className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow-sm"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div className="absolute bottom-3.5 left-5 right-5 z-20 flex items-center gap-2">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeSlide
                        ? 'w-7 bg-[#17CF97]'
                        : 'w-2.5 bg-white/55 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Simple 3-Step "How HomeBase Works" Strip */}
      <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-16">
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
                className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-2.5"
              >
                <span className="inline-block text-[12px] font-bold tracking-wider text-[#147A6E]">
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
              <div className="rounded-2xl overflow-hidden bg-[#122D2D] border border-[#E2E8F0] aspect-[4/3]">
                {failedImages.ownerRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#D1E5E4]">
                    <Building2 className="h-10 w-10 text-[#17CF97]" />
                  </div>
                ) : (
                  <img
                    src={OWNER_IMAGE}
                    alt="Residential apartment building in Dhaka"
                    loading="lazy"
                    onError={() => markImageFailed('ownerRow')}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[13px] font-semibold text-[#147A6E]">{t.ownerRow.heading}</p>
              <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0F172A] leading-snug">
                {t.ownerRow.title}
              </h2>
              <ul className="space-y-3 pt-1">
                {t.ownerRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-[#334155]">
                    <Check className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#147A6E] hover:text-[#0F5E55] transition-colors"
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
              <div className="rounded-2xl overflow-hidden bg-[#122D2D] border border-[#E2E8F0] aspect-[4/3]">
                {failedImages.residentRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#D1E5E4]">
                    <Smartphone className="h-10 w-10 text-[#17CF97]" />
                  </div>
                ) : (
                  <img
                    src={RESIDENT_IMAGE}
                    alt="Bright modern apartment living room"
                    loading="lazy"
                    onError={() => markImageFailed('residentRow')}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-6 lg:order-1 space-y-5">
              <p className="text-[13px] font-semibold text-[#147A6E]">{t.residentRow.heading}</p>
              <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0F172A] leading-snug">
                {t.residentRow.title}
              </h2>
              <ul className="space-y-3 pt-1">
                {t.residentRow.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-[15px] text-[#334155]">
                    <Check className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/register?join=HB-AZIZUL"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[13.5px] font-semibold transition-colors"
                >
                  <KeyRound className="h-4 w-4 text-[#147A6E]" />
                  {t.residentRow.cta}
                </Link>
              </div>
            </div>
          </div>

          {/* Dark Executive Teal CTA Banner linking to /pricing */}
          <div className="rounded-2xl bg-[#122D2D] text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-[22px] sm:text-[26px] font-bold leading-snug">
                {t.pricingBannerTitle}
              </h2>
              <p className="text-[14.5px] text-[#D1E5E4]">{t.pricingBannerSub}</p>
            </div>
            <Link
              to="/pricing"
              className="shrink-0 inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#122D2D] text-[14px] font-semibold transition-colors"
            >
              {t.pricingBannerBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Compact Live Demo Strip */}
      <section className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-[22px] font-bold text-[#0F172A]">{t.demo.title}</h2>
              <p className="text-[14.5px] text-[#475569]">{t.demo.sub}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[13px]">
                {t.demo.roles.map((r) => (
                  <div
                    key={r.email}
                    className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-[#0F172A]">{r.role}</span>
                    <span className="font-mono text-[12px] text-[#334155] truncate">{r.email}</span>
                  </div>
                ))}
              </div>
              <p className="text-[13px] text-[#334155]">
                {t.demo.joinLabel}{' '}
                <span className="font-mono font-semibold text-[#147A6E]">HB-AZIZUL</span>
              </p>
            </div>
            <div className="shrink-0">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors"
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
