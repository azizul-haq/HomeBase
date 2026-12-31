import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getDefaultRouteForUser } from '@/lib/utils';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  Copy,
  FileText,
  KeyRound,
  MapPin,
  Receipt,
  Smartphone,
  Wrench,
} from 'lucide-react';

const STEP_ICONS = [
  { name: 'apartment', fallback: Building2 },
  { name: 'bill', fallback: FileText },
  { name: 'receipt', fallback: Receipt },
];

const ROLE_ICONS = [
  { name: 'real-estate', fallback: Building2 },
  { name: 'manager', fallback: Briefcase },
  { name: 'maintenance', fallback: Wrench },
  { name: 'key', fallback: KeyRound },
];

const COPY = {
  en: {
    heroEyebrow: 'Apartment Management for Bangladesh',
    heroTitle: 'Manage flat rent, utility bills, and tenants without paper registers.',
    heroSub:
      'Handle monthly house rent, DESCO/DPDC electricity sub-meters, Titas gas, WASA, service charges, and PDF money receipts from one place.',
    heroPrimary: 'Request Setup',
    heroSecondary: 'Explore Features',
    openWorkspace: 'Open Workspace',
    heroChecks: [
      'DESCO, DPDC, Titas & WASA billing',
      'Printable PDF rent slips & receipts',
      'Separate portal for every tenant',
    ],
    snapshot: {
      title: 'Subash Villa',
      location: 'Dhanmondi, Dhaka',
      period: 'Dec 2026',
      badge: 'Active',
      rows: [
        { label: 'Flat Occupancy', value: '18 / 20 Flats Occupied' },
        { label: 'Monthly Bills Generated', value: '100%' },
        { label: 'Maintenance & Alerts', value: '3 Active · 0 Overdue' },
      ],
    },
    howItWorksEyebrow: 'Step by Step',
    howItWorksTitle: 'How HomeBase works',
    howItWorksSub: 'Move your building from paper rent books to organized monthly billing in three steps.',
    steps: [
      {
        num: '01',
        title: 'Add Buildings & Flats',
        desc: 'Enter your floors, flat numbers (like 4A, 5B), monthly rent, service charge, and tenant NID details once.',
      },
      {
        num: '02',
        title: 'Enter Meter Readings & Bill',
        desc: 'Add monthly electricity sub-meter units along with fixed gas, water, and lift charges to generate all flat bills together.',
      },
      {
        num: '03',
        title: 'Collect Rent & Give Receipts',
        desc: 'Record cash, bKash, Nagad, or bank transfer payments and download official PDF money receipts immediately.',
      },
    ],
    ownerRow: {
      heading: 'For Landlords & Building Owners',
      photoTag: 'Gulshan & Banani Residences',
      title: 'Keep rent collection, dues, and building expenses clear every month.',
      bullets: [
        'Prepare monthly flat bills and printable PDF money receipts in minutes',
        'Record plumber, electrician, lift, and generator expenses with full history',
        'See occupied flats, vacant units, and overdue rent across every building',
      ],
      cta: 'See all features',
    },
    residentRow: {
      heading: 'For Tenants & Flat Residents',
      photoTag: 'Dhaka Residential Apartments',
      title: 'Check monthly bills, meter units, and repair updates from your phone.',
      bullets: [
        'View your lease agreement, security deposit, and monthly electricity meter units',
        'Download rent invoices and paid money receipts anytime without waiting',
        'Join your building using your landlord’s private join code or QR',
      ],
      cta: 'Join with Building Code',
    },
    gallery: {
      eyebrow: 'Across Bangladesh',
      title: 'Works for every size of residential building',
      sub: 'Built for family-owned 6-story buildings, high-rise apartment towers, and multi-building properties across Dhaka, Chattogram, and Sylhet.',
      cards: [
        {
          key: 'towerOne',
          image: BD_APARTMENT_IMAGES.towerOne,
          tag: 'Family Building',
          title: '6–10 Story Residential Buildings',
          meta: '12–24 Flats · Owner or Caretaker',
        },
        {
          key: 'towerTwo',
          image: BD_APARTMENT_IMAGES.towerTwo,
          tag: 'Apartment Tower',
          title: 'High-Rise Residential Towers',
          meta: '30–80 Flats · Manager & Committee',
        },
        {
          key: 'dhakaComplex',
          image: BD_APARTMENT_IMAGES.dhakaSkyline,
          tag: 'Multi-Building',
          title: 'Multiple Buildings & Estates',
          meta: 'Several Properties · Role-Based Staff',
        },
      ],
    },
    pricingBannerTitle: 'Straightforward setup and maintenance plans',
    pricingBannerSub: 'Half-Yearly and Yearly plans designed for residential buildings in Bangladesh.',
    pricingBannerBtn: 'View Plans & Pricing',
    demo: {
      eyebrow: 'Live Demo Accounts',
      title: 'Try the system before deciding',
      sub: 'Sign in with sample Dhaka buildings, flats, meter readings, and monthly invoices across all four roles.',
      joinLabel: 'Resident Join Code:',
      copied: 'Copied',
      copyHint: 'Click to copy',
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
    heroEyebrow: 'বাংলাদেশের অ্যাপার্টমেন্ট ম্যানেজমেন্ট সিস্টেম',
    heroTitle: 'কাগজের খাতা ছাড়াই বাড়িভাড়া, মিটার বিল ও ভাড়াটিয়ার হিসাব রাখুন।',
    heroSub:
      'মাসিক ফ্ল্যাট ভাড়া, ডেসকো/ডিপিডিসি বিদ্যুৎ সাব-মিটার, তিতাস গ্যাস, ওয়াসা, সার্ভিস চার্জ ও PDF মানি রসিদ—সবকিছু পরিচালনা করুন এক জায়গা থেকেই।',
    heroPrimary: 'সেটআপ অনুরোধ',
    heroSecondary: 'সুবিধাসমূহ দেখুন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    heroChecks: [
      'ডেসকো, ডিপিডিসি, তিতাস ও ওয়াসা বিল',
      'প্রিন্টযোগ্য PDF বিল ও টাকার রসিদ',
      'ভাড়াটিয়াদের জন্য আলাদা পোর্টাল',
    ],
    snapshot: {
      title: 'সুবাস ভিলা',
      location: 'ধানমন্ডি, ঢাকা',
      period: 'ডিসেম্বর ২০২৬',
      badge: 'সচল',
      rows: [
        { label: 'ফ্ল্যাট অবস্থা', value: '১৮ / ২০টি ফ্ল্যাট ভাড়া' },
        { label: 'মাসিক বিল তৈরি', value: '১০০%' },
        { label: 'মেরামত ও সতর্কতা', value: '৩টি চলমান · ০ বকেয়া' },
      ],
    },
    howItWorksEyebrow: 'সহজ ৩টি ধাপ',
    howItWorksTitle: 'HomeBase কীভাবে কাজ করে',
    howItWorksSub: 'কাগজের ভাড়ার খাতা থেকে ডিজিটাল মাসিক বিলে আসুন মাত্র তিনটি ধাপে।',
    steps: [
      {
        num: '০১',
        title: 'ভবন ও ফ্ল্যাট যুক্ত করুন',
        desc: 'ফ্লোর, ফ্ল্যাট নম্বর (যেমন 4A, 5B), মাসিক ভাড়া, সার্ভিস চার্জ ও ভাড়াটিয়ার NID তথ্য একবার যুক্ত করুন।',
      },
      {
        num: '০২',
        title: 'মিটার রিডিং ও বিল তৈরি',
        desc: 'প্রতি মাসের বিদ্যুৎ মিটারের ইউনিট এবং গ্যাস, পানি ও লিফট চার্জ দিয়ে একসাথে সবার বিল তৈরি করুন।',
      },
      {
        num: '০৩',
        title: 'ভাড়া আদায় ও রসিদ প্রদান',
        desc: 'নগদ, বিকাশ, নগদ বা ব্যাংক ট্রান্সফারে ভাড়া গ্রহণ করে সাথে সাথেই PDF মানি রসিদ দিন।',
      },
    ],
    ownerRow: {
      heading: 'বাড়িওয়ালা ও ভবন মালিকদের জন্য',
      photoTag: 'গুলশান ও বনানী রেসিডেন্স',
      title: 'প্রতি মাসের ভাড়া আদায়, বকেয়া ও ভবনের খরচ রাখুন পরিষ্কার।',
      bullets: [
        'কয়েক মিনিটেই সব ফ্ল্যাটের মাসিক বিল ও প্রিন্টযোগ্য PDF রসিদ তৈরি করুন',
        'প্লাম্বার, ইলেকট্রিশিয়ান, লিফট ও জেনারেটরের খরচ তারিখের সাথে লিখে রাখুন',
        'কোন ফ্ল্যাট খালি আছে আর কার কত টাকা বকেয়া তা এক নজরে দেখুন',
      ],
      cta: 'সব সুবিধাসমূহ দেখুন',
    },
    residentRow: {
      heading: 'ভাড়াটিয়াদের জন্য',
      photoTag: 'ঢাকার আবাসিক অ্যাপার্টমেন্ট',
      title: 'মোবাইল থেকেই মাসিক বিল, মিটার ইউনিট ও মেরামতের আপডেট দেখুন।',
      bullets: [
        'আপনার ভাড়া চুক্তি, জামানতের টাকা ও প্রতি মাসের বিদ্যুৎ মিটারের হিসাব দেখুন',
        'যেকোনো সময় মাসিক বিলের কপি ও পরিশোধিত টাকার রসিদ ডাউনলোড করুন',
        'মালিকের দেওয়া ভবন কোড বা QR দিয়ে কয়েক মিনিটেই যুক্ত হন',
      ],
      cta: 'ভবন কোড দিয়ে যুক্ত হন',
    },
    gallery: {
      eyebrow: 'সারাদেশের ভবনের জন্য',
      title: 'ছোট-বড় সব ধরনের আবাসিক ভবনে ব্যবহারযোগ্য',
      sub: '৬ তলা পারিবারিক বাড়ি থেকে শুরু করে ঢাকা, চট্টগ্রাম ও সিলেটের বহুতল অ্যাপার্টমেন্ট ও একাধিক ভবন পরিচালনার জন্য।',
      cards: [
        {
          key: 'towerOne',
          image: BD_APARTMENT_IMAGES.towerOne,
          tag: 'পারিবারিক ভবন',
          title: '৬–১০ তলা আবাসিক ভবন',
          meta: '১২–২৪টি ফ্ল্যাট · মালিক বা কেয়ারটেকার',
        },
        {
          key: 'towerTwo',
          image: BD_APARTMENT_IMAGES.towerTwo,
          tag: 'অ্যাপার্টমেন্ট টাওয়ার',
          title: 'বহুতল আবাসিক টাওয়ার',
          meta: '৩০–৮০টি ফ্ল্যাট · ম্যানেজার ও কমিটি',
        },
        {
          key: 'dhakaComplex',
          image: BD_APARTMENT_IMAGES.dhakaSkyline,
          tag: 'একাধিক ভবন',
          title: 'একাধিক বাড়ি ও হাউজিং',
          meta: 'একাধিক ভবন · আলাদা স্টাফ অ্যাক্সেস',
        },
      ],
    },
    pricingBannerTitle: 'সহজ ও স্বচ্ছ সেটআপ ও রক্ষণাবেক্ষণ প্যাকেজ',
    pricingBannerSub: 'বাংলাদেশের আবাসিক ভবনের জন্য ষাণ্মাসিক ও বাৎসরিক প্যাকেজ।',
    pricingBannerBtn: 'প্যাকেজ ও মূল্য দেখুন',
    demo: {
      eyebrow: 'লাইভ ডেমো অ্যাকাউন্ট',
      title: 'সিদ্ধান্ত নেওয়ার আগে নিজে ব্যবহার করে দেখুন',
      sub: 'ঢাকার নমুনা ভবন, ফ্ল্যাট, মিটার রিডিং ও বিলসহ চারটি আলাদা রোলে লগইন করে পরীক্ষা করুন।',
      joinLabel: 'ভাড়াটিয়া জয়েন কোড:',
      copied: 'কপি হয়েছে',
      copyHint: 'কপি করতে ক্লিক করুন',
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
  const [copiedValue, setCopiedValue] = useState('');

  const t = COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

  const markImageFailed = (key) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const handleCopy = (value) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedValue(value);
    window.setTimeout(() => {
      setCopiedValue((curr) => (curr === value ? '' : curr));
    }, 1800);
  };

  return (
    <>
      {/* 1. Full-Bleed Architectural Hero (Sharp Dhaka Residence + Directional Scrim) */}
      <section className="relative overflow-hidden bg-[#123B36] min-h-[560px] lg:min-h-[640px] flex items-center py-14 sm:py-16 lg:py-24">
        <img
          src={BD_APARTMENT_IMAGES.modernLobby.src}
          alt={BD_APARTMENT_IMAGES.modernLobby.alt}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Single clean directional scrim: readable on left, crystal-clear apartment architecture on right */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091D1A]/85 via-[#0E2E29]/55 to-[#0E2E29]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091D1A]/50 via-transparent to-transparent lg:hidden"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#A9CDB8]">
              {t.heroEyebrow}
            </p>

            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[52px] font-extrabold font-display text-white tracking-[-0.03em] leading-[1.08]">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-[16px] sm:text-[17.5px] text-[#E4EEEA] max-w-xl leading-relaxed">
              {t.heroSub}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-[#A9CDB8] hover:bg-[#BEDBC9] text-[#0C2522] font-bold px-6 py-3.5 rounded-xl shadow-[0_12px_28px_-8px_rgba(12,37,34,0.55)] transition-all active:scale-[0.99] text-[14.5px]"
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

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap gap-x-6 gap-y-2.5 text-[13.5px] text-[#D8E7E1]">
              {t.heroChecks.map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-[#3E8E7E]/30 border border-[#A9CDB8]/40 text-[#A9CDB8] flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Frosted-Glass Building Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#0C2522]/85 backdrop-blur-xl border border-[#A9CDB8]/25 rounded-2xl p-5 sm:p-6 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#E4EEEA]/10 border border-[#A9CDB8]/30 flex items-center justify-center shrink-0">
                    <Icons8Icon
                      name="apartment"
                      size={28}
                      fallback={Building2}
                      fallbackClassName="h-5 w-5 text-[#A9CDB8]"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[16px] font-bold font-display text-white leading-tight truncate">
                      {t.snapshot.title}
                    </div>
                    <div className="text-[12px] sm:text-[12.5px] text-[#A9CDB8] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{t.snapshot.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.snapshot.period}</span>
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3E8E7E]/25 border border-[#A9CDB8]/40 px-2.5 py-1 text-[11.5px] font-semibold text-[#E4EEEA] shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#A9CDB8]" />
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
                      <span className="text-[12.5px] text-[#C8DFD6]">{row.label}</span>
                      <span className="text-[13.5px] font-semibold text-white tabular-nums text-right">
                        {row.value}
                      </span>
                    </div>
                    {idx === 0 && (
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-[90%] rounded-full bg-gradient-to-r from-[#3E8E7E] to-[#A9CDB8]" />
                      </div>
                    )}
                    {idx === 1 && (
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-full rounded-full bg-[#A9CDB8]" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3-Step "How HomeBase Works" with Icons8 Fluency */}
      <section className="bg-[#F7FAF8] border-b border-[#D8E5DF] py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-11">
          <div className="max-w-xl space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
              {t.howItWorksEyebrow}
            </p>
            <h2 className="text-[26px] sm:text-[32px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
              {t.howItWorksTitle}
            </h2>
            <p className="text-[15.5px] text-[#425B57] leading-relaxed">{t.howItWorksSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.steps.map((step, index) => {
              const iconCfg = STEP_ICONS[index];
              return (
                <div
                  key={step.num}
                  className="group rounded-2xl bg-white border border-[#D8E5DF] p-7 shadow-card hover:shadow-card-hover hover:border-[#A9CDB8] transition-all duration-200 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-14 w-14 p-2.5 rounded-2xl bg-[#E4EEEA] border border-[#C9DDD3] flex items-center justify-center group-hover:bg-[#DCEAE4] transition-colors">
                      <Icons8Icon
                        name={iconCfg.name}
                        size={32}
                        fallback={iconCfg.fallback}
                        fallbackClassName="h-6 w-6 text-[#123B36]"
                      />
                    </div>
                    <span className="inline-flex h-7 px-2.5 items-center justify-center rounded-full bg-[#F7FAF8] border border-[#D8E5DF] text-[12px] font-bold tracking-wider text-[#3E8E7E] group-hover:bg-[#123B36] group-hover:text-[#A9CDB8] group-hover:border-[#123B36] transition-colors">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-[18px] font-bold font-display text-[#123B36] tracking-[-0.01em]">
                    {step.title}
                  </h3>
                  <p className="text-[14px] text-[#425B57] leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Alternating Authentic Dhaka Apartment Highlights */}
      <section className="bg-white py-16 sm:py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20 lg:space-y-24">
          {/* Row 1: For Property Owners */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden bg-[#123B36] border border-[#D8E5DF] shadow-[0_18px_42px_-16px_rgba(18,59,54,0.24)] aspect-[4/3]">
                {failedImages.ownerRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#E4EEEA]">
                    <Building2 className="h-10 w-10 text-[#A9CDB8]" />
                  </div>
                ) : (
                  <img
                    src={BD_APARTMENT_IMAGES.dhakaComplex.src}
                    alt={BD_APARTMENT_IMAGES.dhakaComplex.alt}
                    loading="lazy"
                    onError={() => markImageFailed('ownerRow')}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                )}
                <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#123B36]/85 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[12px] font-medium text-white">
                  <MapPin className="h-3.5 w-3.5 text-[#A9CDB8]" />
                  <span>{t.ownerRow.photoTag}</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
                {t.ownerRow.heading}
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em] leading-[1.18]">
                {t.ownerRow.title}
              </h2>
              <ul className="space-y-3.5 pt-1">
                {t.ownerRow.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-3 text-[15px] text-[#2F4844] leading-relaxed"
                  >
                    <span className="h-5 w-5 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] text-[#123B36] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#123B36] hover:text-[#3E8E7E] transition-colors group"
                >
                  {t.ownerRow.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: For Residents (Authentic Dhaka Brick & Concrete Residential Apartment) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 lg:order-2">
              <div className="relative rounded-2xl overflow-hidden bg-[#123B36] border border-[#D8E5DF] shadow-[0_18px_42px_-16px_rgba(18,59,54,0.22)] aspect-[4/3]">
                {failedImages.residentRow ? (
                  <div className="w-full h-full flex items-center justify-center text-[#E4EEEA]">
                    <Smartphone className="h-10 w-10 text-[#A9CDB8]" />
                  </div>
                ) : (
                  <img
                    src={BD_APARTMENT_IMAGES.towerThree.src}
                    alt={BD_APARTMENT_IMAGES.towerThree.alt}
                    loading="lazy"
                    onError={() => markImageFailed('residentRow')}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                )}
                <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#123B36]/85 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[12px] font-medium text-white">
                  <MapPin className="h-3.5 w-3.5 text-[#A9CDB8]" />
                  <span>{t.residentRow.photoTag}</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 lg:order-1 space-y-5">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
                {t.residentRow.heading}
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em] leading-[1.18]">
                {t.residentRow.title}
              </h2>
              <ul className="space-y-3.5 pt-1">
                {t.residentRow.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-3 text-[15px] text-[#2F4844] leading-relaxed"
                  >
                    <span className="h-5 w-5 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] text-[#123B36] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/w/md-azizul-haques-workspace/register"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-[#C8DDD3] bg-[#F7FAF8] hover:bg-[#E4EEEA] hover:border-[#A9CDB8] text-[#123B36] text-[14px] font-semibold shadow-sm transition-all"
                >
                  <KeyRound className="h-4 w-4 text-[#3E8E7E]" />
                  {t.residentRow.cta}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Authentic Bangladeshi Apartment Portfolio Showcase */}
      <section className="bg-[#F7FAF8] border-y border-[#D8E5DF] py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
              {t.gallery.eyebrow}
            </p>
            <h2 className="text-[26px] sm:text-[32px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
              {t.gallery.title}
            </h2>
            <p className="text-[15px] text-[#425B57] leading-relaxed">{t.gallery.sub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.gallery.cards.map((card) => (
              <div
                key={card.key}
                className="group rounded-2xl overflow-hidden bg-white border border-[#D8E5DF] shadow-card hover:shadow-card-hover hover:border-[#A9CDB8] transition-all duration-200 flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#123B36] overflow-hidden">
                  {failedImages[card.key] ? (
                    <div className="w-full h-full flex items-center justify-center text-[#A9CDB8]">
                      <Building2 className="h-8 w-8" />
                    </div>
                  ) : (
                    <img
                      src={card.image.src}
                      alt={card.image.alt}
                      loading="lazy"
                      onError={() => markImageFailed(card.key)}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#123B36]/85 backdrop-blur-md border border-white/15 px-3 py-1 text-[11.5px] font-semibold text-[#E4EEEA]">
                    {card.tag}
                  </span>
                </div>
                <div className="p-5 space-y-1.5 flex-1">
                  <h3 className="text-[16.5px] font-bold font-display text-[#123B36]">
                    {card.title}
                  </h3>
                  <p className="text-[13.5px] text-[#425B57]">{card.meta}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Executive Forest Pricing Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#123B36] via-[#174842] to-[#1F5C53] text-white p-8 sm:p-11 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_20px_50px_-15px_rgba(18,59,54,0.35)] border border-[#A9CDB8]/20">
            <div className="space-y-2.5 max-w-xl relative z-10">
              <h2 className="text-[24px] sm:text-[28px] font-bold font-display tracking-[-0.02em] leading-snug">
                {t.pricingBannerTitle}
              </h2>
              <p className="text-[15px] text-[#D8E7E1] leading-relaxed">{t.pricingBannerSub}</p>
            </div>
            <Link
              to="/pricing"
              className="relative z-10 shrink-0 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#A9CDB8] hover:bg-[#BEDBC9] text-[#0C2522] text-[14px] font-bold shadow-md transition-all active:scale-[0.99]"
            >
              {t.pricingBannerBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Interactive Live Demo Strip with Icons8 Role Icons + One-Click Copy */}
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#D8E5DF] bg-[#F7FAF8] p-6 sm:p-9 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 flex-1 min-w-0">
              <div className="space-y-1.5">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
                  {t.demo.eyebrow}
                </p>
                <h2 className="text-[23px] sm:text-[26px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
                  {t.demo.title}
                </h2>
                <p className="text-[14.5px] text-[#425B57]">{t.demo.sub}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {t.demo.roles.map((r, idx) => {
                  const roleIcon = ROLE_ICONS[idx];
                  const isCopied = copiedValue === r.email;
                  return (
                    <button
                      type="button"
                      key={r.email}
                      onClick={() => handleCopy(r.email)}
                      title={t.demo.copyHint}
                      className="text-left rounded-xl bg-white hover:bg-[#E4EEEA]/60 border border-[#D8E5DF] hover:border-[#A9CDB8] px-3.5 py-3 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-[#E4EEEA] border border-[#C9DDD3] flex items-center justify-center shrink-0">
                          <Icons8Icon
                            name={roleIcon.name}
                            size={22}
                            fallback={roleIcon.fallback}
                            fallbackClassName="h-4 w-4 text-[#123B36]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#123B36] leading-tight">
                            {r.role}
                          </div>
                          <div className="font-mono text-[11.5px] text-[#425B57] truncate mt-0.5">
                            {r.email}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[#3E8E7E]">
                        {isCopied ? (
                          <span className="inline-flex items-center gap-1 text-[#123B36]">
                            <Check className="h-3.5 w-3.5" />
                            {t.demo.copied}
                          </span>
                        ) : (
                          <Copy className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-[13px] text-[#425B57] flex flex-wrap items-center gap-2">
                <span>{t.demo.joinLabel}</span>
                <button
                  type="button"
                  onClick={() => handleCopy('HB-AZIZUL')}
                  title={t.demo.copyHint}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4EEEA] hover:bg-[#D5E5DE] border border-[#A9CDB8] px-2.5 py-1 font-mono text-[12.5px] font-bold text-[#123B36] transition-colors"
                >
                  <span>HB-AZIZUL</span>
                  {copiedValue === 'HB-AZIZUL' ? (
                    <Check className="h-3 w-3 text-[#3E8E7E]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#3E8E7E]" />
                  )}
                </button>
              </div>
            </div>

            <div className="shrink-0">
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[14px] font-semibold shadow-sm transition-all active:scale-[0.99]"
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
