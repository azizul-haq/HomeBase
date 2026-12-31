import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import { ArrowRight, Building2, CreditCard, Lock, MapPin, Users, Wrench } from 'lucide-react';

const ROLE_ICON_CONFIG = [
  { name: 'real-estate', fallback: Building2 },
  { name: 'manager', fallback: CreditCard },
  { name: 'conference-call', fallback: Users },
  { name: 'maintenance', fallback: Wrench },
];

const ABOUT_COPY = {
  en: {
    bannerPill: 'ABOUT HOMEBASE',
    bannerTitle: 'Built for how apartment buildings actually run in Bangladesh',
    bannerSub:
      'Keep house rent, electricity sub-meters, service charges, repairs, and tenant records organized without paper notebooks.',
    splitPill: 'WHY WE BUILT THIS',
    splitTitle: 'A practical alternative to paper rent books and scattered spreadsheets',
    p1: 'Preparing monthly flat bills, calculating electricity meter units, writing money receipts, and checking unpaid dues takes hours every month when tracked on paper or Excel. HomeBase puts those everyday tasks into one clean system.',
    p2: 'Designed around real residential buildings in Dhaka and across Bangladesh, HomeBase gives property owners, caretakers or managers, maintenance staff, and tenants separate logins so everyone sees only what they need.',
    photoBadge: 'Built for Dhaka & Bangladesh Residences',
    stats: [
      { value: '12+', label: 'Core building tools' },
      { value: '5', label: 'Role-based accounts' },
      { value: '4', label: 'Printable PDF formats' },
      { value: '100%', label: 'Private per building' },
    ],
    roles: [
      {
        featured: true,
        title: 'Property Owner',
        desc: 'Track rent collection across all flats, review income and expenses, control staff permissions, and get alerted if a record is deleted.',
      },
      {
        featured: false,
        title: 'Caretaker / Manager',
        desc: 'Enter monthly meter readings, generate flat bills, collect rent, and handle tenant move-ins within the permissions set by the owner.',
      },
      {
        featured: false,
        title: 'Tenants & Residents',
        desc: 'Sign in from phone or computer to check monthly bills, meter units, paid PDF receipts, notices, and repair requests.',
      },
      {
        featured: false,
        title: 'Maintenance Staff',
        desc: 'Handle assigned repair tickets, tenant issue photos, mechanic contacts, and complaints without seeing rent or financial accounts.',
      },
    ],
    privacyNote:
      "Private building data: every owner's buildings, tenant records, and accounts stay strictly separated from other workspaces.",
    howPill: 'GETTING STARTED',
    howTitle: 'Set up your building in three steps',
    steps: [
      {
        num: '1',
        title: 'Share your building details',
        desc: 'Send us your name, mobile number, and flat count through the contact form. Our team replies within one working day.',
      },
      {
        num: '2',
        title: 'Configure flats & utility rates',
        desc: 'We create your Owner account, set up your buildings, flat rents, and utility types (DESCO, Titas, WASA, service charge), and generate your tenant Join QR.',
      },
      {
        num: '3',
        title: 'Start monthly billing & tracking',
        desc: 'Generate monthly rent and meter bills, issue PDF money receipts, and give your caretaker and tenants their own accounts.',
      },
    ],
    ctaTitle: 'Move your building off paper registers',
    ctaSub:
      'Straightforward setup, Half-Yearly or Yearly plans, and direct onboarding support from Dhaka.',
    ctaPrimary: 'Request Setup',
    ctaSecondary: 'View Plans & Pricing',
  },
  bn: {
    bannerPill: 'আমাদের সম্পর্কে',
    bannerTitle: 'বাংলাদেশের আবাসিক ভবনের বাস্তব চাহিদা অনুযায়ী তৈরি',
    bannerSub:
      'কাগজের খাতা ছাড়াই মাসিক বাড়িভাড়া, বিদ্যুৎ সাব-মিটার, সার্ভিস চার্জ, মেরামত ও ভাড়াটিয়ার তথ্য গুছিয়ে রাখুন।',
    splitPill: 'কেন HomeBase',
    splitTitle: 'কাগজের ভাড়ার খাতা ও এলোমেলো এক্সেলের সহজ সমাধান',
    p1: 'প্রতি মাসে ফ্ল্যাটের বিল তৈরি করা, বিদ্যুৎ মিটারের ইউনিট হিসাব করা, টাকার রসিদ লেখা আর কার কত টাকা বাকি তা খুঁজে বের করা কাগজ বা এক্সেলে অনেক সময়সাপেক্ষ। HomeBase এই প্রতিদিনের কাজগুলোকে সহজ করে দেয়।',
    p2: 'ঢাকা ও বাংলাদেশের আবাসিক ভবনের ধরন অনুযায়ী তৈরি এই সিস্টেমে ভবন মালিক, ম্যানেজার বা কেয়ারটেকার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়া—সবার জন্য আলাদা লগইন থাকে।',
    photoBadge: 'ঢাকা ও বাংলাদেশের আবাসিক ভবনের জন্য নির্মিত',
    stats: [
      { value: '১২+', label: 'প্রয়োজনীয় সুবিধা' },
      { value: '৫', label: 'আলাদা ইউজার রোল' },
      { value: '৪', label: 'প্রিন্টযোগ্য PDF রসিদ' },
      { value: '১০০%', label: 'আলাদা ও নিরাপদ ডেটা' },
    ],
    roles: [
      {
        featured: true,
        title: 'ভবন মালিক (Owner)',
        desc: 'সব ফ্ল্যাটের ভাড়া আদায়, আয়-ব্যয়ের হিসাব, স্টাফদের কাজের সীমা নির্ধারণ এবং কোনো তথ্য মুছলে সাথে সাথে সতর্কবার্তা দেখুন।',
      },
      {
        featured: false,
        title: 'ম্যানেজার / কেয়ারটেকার',
        desc: 'মালিকের দেওয়া অনুমতির ভেতর থেকে মিটার রিডিং লেখা, মাসিক বিল তৈরি, ভাড়া গ্রহণ ও নতুন ভাড়াটিয়া যুক্ত করার কাজ করুন।',
      },
      {
        featured: false,
        title: 'ভাড়াটিয়া (Residents)',
        desc: 'মোবাইল বা কম্পিউটার থেকে মাসিক বিল, মিটার ইউনিট, পরিশোধিত PDF রসিদ, ভবনের নোটিশ ও মেরামতের আপডেট দেখুন।',
      },
      {
        featured: false,
        title: 'মেইনটেন্যান্স স্টাফ',
        desc: 'আর্থিক হিসাব না দেখেই শুধু মেরামতের কাজ, ভাড়াটিয়ার পাঠানো ছবি, মিস্ত্রির নম্বর ও অভিযোগগুলো সমাধান করুন।',
      },
    ],
    privacyNote:
      'ব্যক্তিগত ও সুরক্ষিত হিসাব: প্রতিটি ভবন মালিকের ফ্ল্যাট, ভাড়াটিয়া ও আর্থিক তথ্য সম্পূর্ণ আলাদাভাবে সংরক্ষিত থাকে।',
    howPill: 'শুরুর ধাপসমূহ',
    howTitle: 'তিনটি সহজ ধাপে ভবন যুক্ত করুন',
    steps: [
      {
        num: '১',
        title: 'ভবনের তথ্য জানান',
        desc: 'আপনার নাম, মোবাইল নম্বর ও ফ্ল্যাট সংখ্যা ফর্মে জমা দিন। এক কর্মদিবসের মধ্যে আমাদের টিম যোগাযোগ করবে।',
      },
      {
        num: '২',
        title: 'ফ্ল্যাট ও বিলের ধরন সেটআপ',
        desc: 'আপনার Owner অ্যাকাউন্ট, ভবন, ফ্ল্যাট ভাড়া, ডেসকো/তিতাস/ওয়াসা ও সার্ভিস চার্জ সেট করে ভাড়াটিয়া জয়েন QR দেওয়া হয়।',
      },
      {
        num: '৩',
        title: 'মাসিক বিল ও রসিদ চালু করুন',
        desc: 'মাসিক ভাড়া ও মিটার বিল তৈরি করুন, PDF মানি রসিদ দিন এবং ম্যানেজার ও ভাড়াটিয়াদের আলাদা লগইন দিন।',
      },
    ],
    ctaTitle: 'আজই আপনার ভবনের হিসাব গুছিয়ে নিন',
    ctaSub:
      'সহজ সেটআপ, ষাণ্মাসিক বা বাৎসরিক প্যাকেজ এবং ঢাকা থেকে সরাসরি অনবোর্ডিং সহায়তা।',
    ctaPrimary: 'সেটআপ অনুরোধ',
    ctaSecondary: 'প্যাকেজ ও মূল্য দেখুন',
  },
};

export default function AboutPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = ABOUT_COPY[lang];

  return (
    <div className="bg-white">
      {/* 1. Executive Forest Architectural Banner with subtle Dhaka skyline depth */}
      <section className="relative overflow-hidden bg-[#123B36] text-white py-16 lg:py-20 border-b border-[#A9CDB8]/15">
        <img
          src={BD_APARTMENT_IMAGES.dhakaComplex.src}
          alt={BD_APARTMENT_IMAGES.dhakaComplex.alt}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0C2522]/95 via-[#123B36]/90 to-[#1B5149]/80"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#A9CDB8]">
            {t.bannerPill}
          </p>
          <h1 className="text-[34px] sm:text-[44px] lg:text-[48px] font-extrabold font-display tracking-[-0.03em] leading-[1.1] max-w-2xl">
            {t.bannerTitle}
          </h1>
          <p className="text-[16px] text-[#D8E7E1] max-w-xl leading-relaxed">{t.bannerSub}</p>
        </div>
      </section>

      {/* 2. Main Split Section: Story + Dhaka Photo + Stats + 2x2 Role Cards */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
              {t.splitPill}
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em] leading-[1.18]">
              {t.splitTitle}
            </h2>
            <p className="text-[15px] text-[#425B57] leading-relaxed">{t.p1}</p>
            <p className="text-[15px] text-[#425B57] leading-relaxed">{t.p2}</p>

            {/* Authentic Dhaka Residential Visual */}
            <div className="relative rounded-2xl overflow-hidden border border-[#D8E5DF] bg-[#123B36] aspect-[16/9] shadow-card">
              <img
                src={BD_APARTMENT_IMAGES.towerOne.src}
                alt={BD_APARTMENT_IMAGES.towerOne.alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#123B36]/85 backdrop-blur-md border border-white/15 px-3 py-1 text-[12px] font-medium text-white">
                <MapPin className="h-3.5 w-3.5 text-[#A9CDB8]" />
                <span>{t.photoBadge}</span>
              </div>
            </div>

            {/* 4 Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {t.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-2xl bg-[#F7FAF8] border border-[#D8E5DF] p-4 text-center space-y-1 shadow-card"
                >
                  <div className="text-[24px] font-bold font-display text-[#123B36] tabular-nums">
                    {st.value}
                  </div>
                  <div className="text-[12px] font-medium text-[#425B57] leading-snug">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: 2x2 Role Cards with Icons8 Fluency + Privacy Banner */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {t.roles.map((r, idx) => {
                const iconCfg = ROLE_ICON_CONFIG[idx] || ROLE_ICON_CONFIG[0];
                return (
                  <div
                    key={r.title}
                    className={
                      r.featured
                        ? 'bg-gradient-to-br from-[#123B36] to-[#1B5149] text-white rounded-2xl p-6 border border-[#A9CDB8]/30 shadow-[0_14px_32px_-10px_rgba(18,59,54,0.32)] space-y-3'
                        : 'bg-white border border-[#D8E5DF] rounded-2xl p-6 shadow-card hover:border-[#A9CDB8] transition-colors space-y-3'
                    }
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        r.featured
                          ? 'bg-white/10 border border-[#A9CDB8]/30'
                          : 'bg-[#E4EEEA] border border-[#C8DDD3]'
                      }`}
                    >
                      <Icons8Icon
                        name={iconCfg.name}
                        size={26}
                        fallback={iconCfg.fallback}
                        fallbackClassName={`h-5 w-5 ${
                          r.featured ? 'text-[#A9CDB8]' : 'text-[#123B36]'
                        }`}
                      />
                    </div>
                    <h3
                      className={`text-[16.5px] font-bold font-display ${
                        r.featured ? 'text-white' : 'text-[#123B36]'
                      }`}
                    >
                      {r.title}
                    </h3>
                    <p
                      className={`text-[13.5px] leading-relaxed ${
                        r.featured ? 'text-[#D8E7E1]' : 'text-[#425B57]'
                      }`}
                    >
                      {r.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-[#A9CDB8] bg-[#E4EEEA]/70 px-4 py-3.5 flex items-center gap-3 text-[13.5px] text-[#123B36] font-medium">
              <Lock className="h-4 w-4 text-[#3E8E7E] shrink-0" />
              <span>{t.privacyNote}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Get Started in Three Steps */}
      <section className="bg-[#F7FAF8] border-t border-[#D8E5DF] py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center space-y-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
              {t.howPill}
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
              {t.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {t.steps.map((step, idx) => (
              <div key={step.num} className="relative flex flex-col">
                {idx < t.steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute top-11 -right-4 w-5 border-t-2 border-dashed border-[#A9CDB8] z-10"
                  />
                )}
                <div className="flex-1 rounded-2xl bg-white border border-[#D8E5DF] p-7 shadow-card space-y-4">
                  <div className="w-9 h-9 rounded-xl bg-[#123B36] text-[#A9CDB8] font-bold text-[15px] flex items-center justify-center shadow-sm">
                    {step.num}
                  </div>
                  <h3 className="text-[17px] font-bold font-display text-[#123B36]">
                    {step.title}
                  </h3>
                  <p className="text-[14px] text-[#425B57] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Bottom Brand CTA Banner */}
      <section className="bg-gradient-to-br from-[#0C2522] via-[#123B36] to-[#1B5149] text-white py-16 border-t border-[#A9CDB8]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-[26px] sm:text-[32px] font-bold font-display tracking-[-0.02em] leading-tight">
              {t.ctaTitle}
            </h2>
            <p className="text-[15px] text-[#D8E7E1]">{t.ctaSub}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#A9CDB8] hover:bg-[#BEDBC9] text-[#0C2522] text-[14px] font-bold shadow-md transition-all"
            >
              {t.ctaPrimary}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-white/25 hover:bg-white/10 text-white text-[14px] font-semibold transition-colors"
            >
              {t.ctaSecondary}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
