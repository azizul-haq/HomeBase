import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Building2, CreditCard, Lock, Users, Wrench } from 'lucide-react';

const ABOUT_COPY = {
  en: {
    bannerPill: 'ABOUT US',
    bannerTitle: "Your building's digital co-pilot",
    bannerSub:
      'You run the building, and HomeBase keeps your rent bills, utility meters, repairs, and notices organized.',
    splitPill: 'ABOUT HOMEBASE',
    splitTitle: "HomeBase, your building's digital accountant",
    p1: 'Making monthly bills, collecting payments, tracking expenses, and checking pending dues take up hours of a building owner’s or manager’s time when done on paper or Excel. With HomeBase, each task takes a few clicks.',
    p2: 'Everything works cleanly in a web workspace tailored for Bangladesh. Property owners, managers, maintenance staff, and residents each log in with their own account to see exactly what they need.',
    stats: [
      { value: '12+', label: 'Features in one place' },
      { value: '5', label: 'Dedicated user roles' },
      { value: '4', label: 'Official PDF formats' },
      { value: '100%', label: 'Isolated workspaces' },
    ],
    roles: [
      {
        featured: true,
        icon: Building2,
        title: 'Property Owner',
        desc: 'Full portfolio visibility, rent roll, NOI reports, staff permissions, and instant staff deletion alerts.',
      },
      {
        featured: false,
        icon: CreditCard,
        title: 'Property Manager',
        desc: 'Generate monthly bills, enter meter readings, collect payments, and manage tenant move-ins within assigned permissions.',
      },
      {
        featured: false,
        icon: Users,
        title: 'Tenants & Residents',
        desc: 'Log in from phone or laptop to view bills, meter usage, official PDF receipts, notices, and repair status.',
      },
      {
        featured: false,
        icon: Wrench,
        title: 'Maintenance Staff',
        desc: 'View assigned repair work orders, tenant photos, mechanics contacts, and complaints — without access to financial records.',
      },
    ],
    privacyNote:
      "Strict multi-tenant isolation: no property owner can ever view another building workspace's data.",
    howPill: 'HOW IT WORKS',
    howTitle: 'Get started in three steps',
    steps: [
      {
        num: '1',
        title: 'Tell us about your building',
        desc: 'Share your name, phone number, and flat count through our setup form. We reply within one working day.',
      },
      {
        num: '2',
        title: 'We set up your workspace',
        desc: 'We provision your Owner account, configure your buildings, flats, and utility types, and share your resident Join QR.',
      },
      {
        num: '3',
        title: 'Manage bills, staff & residents easily',
        desc: 'Generate monthly rent and meter bills, collect payments, and give residents and staff their own clean logins.',
      },
    ],
    ctaTitle: 'Get your building organized today',
    ctaSub:
      'Structured setup, clear Half-Yearly or Yearly plans, and full guidance for your team.',
    ctaPrimary: 'Request Setup',
    ctaSecondary: 'View Plans & Pricing',
  },
  bn: {
    bannerPill: 'আমাদের সম্পর্কে',
    bannerTitle: 'আপনার ভবনের ডিজিটাল সহযোগী',
    bannerSub:
      'আপনি ভবন পরিচালনা করেন, আর HomeBase আপনার ভাড়ার বিল, মিটার, মেরামত ও নোটিশ গুছিয়ে রাখে।',
    splitPill: 'HomeBase সম্পর্কে',
    splitTitle: 'HomeBase, আপনার ভবনের ডিজিটাল হিসাবরক্ষক',
    p1: 'কাগজের খাতা বা এক্সেল শিটে মাসিক বিল তৈরি, ভাড়া আদায়, খরচ লেখা ও বকেয়ার হিসাব রাখা ভবন মালিক ও ম্যানেজারের অনেক সময় নষ্ট করে। HomeBase-এ প্রতিটি কাজ করা যায় কয়েক ক্লিকেই।',
    p2: 'বাংলাদেশের আবাসিক ভবনের নিয়ম অনুযায়ী তৈরি ওয়েব ওয়ার্কস্পেসে মালিক, ম্যানেজার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়া—প্রত্যেকে আলাদা লগইন করে নিজের প্রয়োজনীয় অংশ দেখতে পারেন।',
    stats: [
      { value: '১২+', label: 'এক জায়গায় সুবিধা' },
      { value: '৫', label: 'আলাদা ইউজার রোল' },
      { value: '৪', label: 'অফিসিয়াল PDF ফরম্যাট' },
      { value: '১০০%', label: 'আলাদা ওয়ার্কস্পেস' },
    ],
    roles: [
      {
        featured: true,
        icon: Building2,
        title: 'ভবন মালিক (Owner)',
        desc: 'সব ভবনের পূর্ণ হিসাব, আয়-ব্যয় রিপোর্ট, স্টাফ পারমিশন এবং স্টাফ ডিলিট অ্যালার্ট সরাসরি দেখুন।',
      },
      {
        featured: false,
        icon: CreditCard,
        title: 'ম্যানেজার (Manager)',
        desc: 'অনুমোদিত পারমিশনের মধ্যে মাসিক বিল তৈরি, মিটার রিডিং, ভাড়া আদায় ও মুভ-ইন পরিচালনা করুন।',
      },
      {
        featured: false,
        icon: Users,
        title: 'ভাড়াটিয়া (Residents)',
        desc: 'মোবাইল বা ল্যাপটপ থেকে মাসিক বিল, মিটার ইউনিট, PDF রসিদ, নোটিশ ও মেরামতের অবস্থা দেখুন।',
      },
      {
        featured: false,
        icon: Wrench,
        title: 'মেইনটেন্যান্স স্টাফ',
        desc: 'মেরামতের কাজ, ভাড়াটিয়ার ছবি, মিস্ত্রির নম্বর ও অভিযোগ দেখুন — আর্থিক তথ্যে কোনো অ্যাক্সেস ছাড়াই।',
      },
    ],
    privacyNote:
      'সম্পূর্ণ আলাদা ওয়ার্কস্পেস: কোনো ভবন মালিক কখনো অন্য কোনো ভবনের তথ্য দেখতে পারবেন না।',
    howPill: 'কীভাবে শুরু করবেন',
    howTitle: 'মাত্র তিনটি ধাপে শুরু করুন',
    steps: [
      {
        num: '১',
        title: 'ভবনের তথ্য দিন',
        desc: 'আপনার নাম, ফোন নম্বর ও ফ্ল্যাট সংখ্যা ফর্মে জমা দিন। এক কর্মদিবসের মধ্যে আমরা যোগাযোগ করবো।',
      },
      {
        num: '২',
        title: 'আমরা ওয়ার্কস্পেস সেটআপ করি',
        desc: 'আপনার Owner অ্যাকাউন্ট, ভবন, ফ্ল্যাট, ইউটিলিটি ও ভাড়াটিয়া জয়েন QR কোড প্রস্তুত করে দেওয়া হয়।',
      },
      {
        num: '৩',
        title: 'সহজেই বিল ও স্টাফ পরিচালনা',
        desc: 'মাসিক ভাড়া ও মিটার বিল তৈরি করুন, পেমেন্ট লিখুন এবং ভাড়াটিয়া ও স্টাফদের লগইন দিন।',
      },
    ],
    ctaTitle: 'আজই আপনার ভবনের হিসাব গুছিয়ে নিন',
    ctaSub:
      'সহজ সেটআপ, ষাণ্মাসিক বা বাৎসরিক প্যাকেজ এবং আপনার টিমের জন্য সম্পূর্ণ সহায়তা।',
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
      {/* 1. Dark Top Banner */}
      <section className="bg-[#0E2620] text-white py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#D9F99D]">
            {t.bannerPill}
          </span>
          <h1 className="text-[32px] sm:text-[42px] lg:text-[46px] font-bold tracking-tight leading-tight max-w-2xl">
            {t.bannerTitle}
          </h1>
          <p className="text-[16px] text-[#D1E5E4] max-w-xl leading-relaxed">{t.bannerSub}</p>
        </div>
      </section>

      {/* 2. Main Split Section: Stats + 2x2 Role Cards */}
      <section className="bg-white py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block rounded-full bg-[#E4FA94] px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#0B0F19] border-0">
              {t.splitPill}
            </span>
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0F172A] leading-tight">
              {t.splitTitle}
            </h2>
            <p className="text-[15px] text-[#334155] leading-relaxed">{t.p1}</p>
            <p className="text-[15px] text-[#334155] leading-relaxed">{t.p2}</p>

            {/* 4 Compact Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              {t.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 text-center space-y-1"
                >
                  <div className="text-[22px] font-bold text-[#0F766E] tabular-nums">
                    {st.value}
                  </div>
                  <div className="text-[12px] text-[#475569] leading-snug">{st.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: 2x2 Role Cards + Dashed Privacy Banner */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {t.roles.map((r) => {
                const Icon = r.icon;
                return (
                  <div
                    key={r.title}
                    className={
                      r.featured
                        ? 'bg-[#E4FA94] text-[#0B0F19] rounded-2xl p-5 border-0 shadow-sm space-y-3'
                        : 'bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-3'
                    }
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        r.featured
                          ? 'bg-white/15 text-white'
                          : 'bg-[#F3F4F6] text-[#0F172A]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3
                      className={`text-[16px] font-bold ${
                        r.featured ? 'text-white' : 'text-[#0F172A]'
                      }`}
                    >
                      {r.title}
                    </h3>
                    <p
                      className={`text-[13.5px] leading-relaxed ${
                        r.featured ? 'text-white/90' : 'text-[#475569]'
                      }`}
                    >
                      {r.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F3F4F6]/60 px-4 py-3 flex items-center gap-3 text-[13.5px] text-[#0F172A]">
              <Lock className="h-4 w-4 text-[#0F766E] shrink-0" />
              <span>{t.privacyNote}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Get Started in Three Steps */}
      <section className="bg-[#F8FAFC] border-t border-[#E5E7EB] py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center space-y-3">
            <span className="inline-block rounded-full bg-[#E4FA94] px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#0B0F19] border-0">
              {t.howPill}
            </span>
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0F172A] tracking-tight">
              {t.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {t.steps.map((step, idx) => (
              <div key={step.num} className="relative flex flex-col">
                {idx < t.steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute top-11 -right-4 w-5 border-t-2 border-dashed border-[#147A6E]/40 z-10"
                  />
                )}
                <div className="flex-1 rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-4">
                  <div className="w-9 h-9 rounded-lg bg-[#0E2620] text-white font-bold text-[15px] flex items-center justify-center">
                    {step.num}
                  </div>
                  <h3 className="text-[17px] font-bold text-[#0F172A]">{step.title}</h3>
                  <p className="text-[14px] text-[#475569] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Bottom Brand CTA Banner */}
      <section className="bg-[#0E2620] text-white py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-[26px] sm:text-[32px] font-bold leading-tight">{t.ctaTitle}</h2>
            <p className="text-[15px] text-[#D1E5E4]">{t.ctaSub}</p>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0 min-w-[200px]">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14px] font-semibold transition-colors"
            >
              {t.ctaPrimary}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-white/30 hover:bg-white/10 text-white text-[14px] font-semibold transition-colors"
            >
              {t.ctaSecondary}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
