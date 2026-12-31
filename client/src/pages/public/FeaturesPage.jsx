import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Check,
  CreditCard,
  FileCheck,
  FileText,
  Gauge,
  ListChecks,
  MessageSquareWarning,
  PhoneCall,
  QrCode,
  Receipt,
  Search,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Wrench,
} from 'lucide-react';

const STATUS_BADGE = {
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Entered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Partial: 'bg-amber-50 text-amber-700 border-amber-200',
  Unpaid: 'bg-sky-50 text-sky-700 border-sky-200',
  Pending: 'bg-sky-50 text-sky-700 border-sky-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
};

const TAB_PREVIEWS = {
  bill_types: {
    title: 'Bill Types',
    searchPlaceholder: 'Search bill type',
    columns: ['#', 'BILL TYPE', 'CALCULATION', 'DEFAULT RATE', 'STATUS'],
    rows: [
      ['1', 'Service Charge', 'Fixed Monthly', '৳2,500', 'Active'],
      ['2', 'Electricity (DESCO)', 'Metered (৳8.5/unit)', 'Metered', 'Active'],
      ['3', 'Gas (Titas)', 'Fixed Monthly', '৳1,080', 'Active'],
      ['4', 'Water & WASA', 'Fixed Monthly', '৳650', 'Active'],
      ['5', 'Generator & Lift', 'Fixed Monthly', '৳800', 'Active'],
    ],
  },
  meter_readings: {
    title: 'Meter Readings',
    searchPlaceholder: 'Search flat or meter',
    columns: ['#', 'FLAT', 'PERIOD', 'PREVIOUS', 'CURRENT', 'UNITS', 'STATUS'],
    rows: [
      ['1', 'A-101', 'Dec 2026', '1,420', '1,610', '190 u', 'Entered'],
      ['2', 'A-102', 'Dec 2026', '980', '1,130', '150 u', 'Entered'],
      ['3', 'B-201', 'Dec 2026', '2,100', '2,340', '240 u', 'Entered'],
      ['4', 'B-202', 'Dec 2026', '1,755', '1,905', '150 u', 'Entered'],
      ['5', 'C-301', 'Dec 2026', '840', '—', '—', 'Pending'],
    ],
  },
  invoices: {
    title: 'Monthly Invoices',
    searchPlaceholder: 'Search invoice or flat',
    columns: ['#', 'INVOICE NO', 'FLAT', 'PERIOD', 'ITEMS', 'TOTAL', 'PAID', 'DUE', 'STATUS'],
    rows: [
      ['1', 'INV-202612-0181', 'A-101', 'Dec 2026', '4 items', '৳32,680', '৳32,680', '৳0', 'Paid'],
      ['2', 'INV-202612-0182', 'A-102', 'Dec 2026', '4 items', '৳28,450', '৳15,000', '৳13,450', 'Partial'],
      ['3', 'INV-202612-0183', 'B-201', 'Dec 2026', '4 items', '৳34,120', '৳0', '৳34,120', 'Unpaid'],
      ['4', 'INV-202612-0184', 'B-202', 'Dec 2026', '4 items', '৳26,900', '৳26,900', '৳0', 'Paid'],
      ['5', 'INV-202611-0144', 'C-301', 'Nov 2026', '4 items', '৳25,500', '৳0', '৳25,500', 'Overdue'],
    ],
  },
  due_list: {
    title: 'Due List',
    searchPlaceholder: 'Search pending flat',
    columns: ['#', 'FLAT', 'TENANT', 'OLDEST DUE', 'TOTAL DUE', 'STATUS'],
    rows: [
      ['1', 'B-201', 'Tariqul Islam', 'Dec 2026', '৳34,120', 'Unpaid'],
      ['2', 'C-301', 'Farhana Yasmin', 'Nov 2026', '৳25,500', 'Overdue'],
      ['3', 'A-102', 'Mahmudul Hasan', 'Dec 2026', '৳13,450', 'Partial'],
      ['4', 'D-402', 'Kamrul Ahsan', 'Dec 2026', '৳22,800', 'Unpaid'],
    ],
  },
  payments: {
    title: 'Payment Entry',
    searchPlaceholder: 'Search receipt or flat',
    columns: ['#', 'RECEIPT NO', 'FLAT', 'METHOD', 'AMOUNT', 'STATUS'],
    rows: [
      ['1', 'REC-202612-0041', 'A-101', 'bKash', '৳32,680', 'Paid'],
      ['2', 'REC-202612-0042', 'B-202', 'Bank', '৳26,900', 'Paid'],
      ['3', 'REC-202612-0043', 'A-102', 'Cash', '৳15,000', 'Partial'],
      ['4', 'REC-202612-0044', 'D-401', 'Nagad', '৳29,500', 'Paid'],
    ],
  },
};

const FEATURES_COPY = {
  en: {
    bannerPill: 'FEATURES',
    bannerTitle: 'Everything you need to run your buildings',
    bannerSub: 'One platform for property owners, managers, maintenance staff, and residents.',
    anchors: [
      { id: 'billing', label: 'Billing & Dues' },
      { id: 'operations', label: 'Operations' },
      { id: 'residents', label: 'Resident Portal' },
      { id: 'all-features', label: 'All Features' },
    ],
    showcasePill: 'RENT & UTILITY BILLING',
    showcaseTitle: 'Monthly bills for every flat, all at once',
    showcaseDesc:
      'Set up fixed charges and metered electricity once. Generate monthly bills for all flats together, record full or partial payments, and see who owes what.',
    tabs: [
      { id: 'bill_types', label: 'Bill Types', icon: ListChecks },
      { id: 'meter_readings', label: 'Meter Readings', icon: Gauge },
      { id: 'invoices', label: 'Monthly Invoices', icon: Receipt },
      { id: 'due_list', label: 'Due List', icon: FileText },
      { id: 'payments', label: 'Payment Entry', icon: CreditCard },
    ],
    opsCard: {
      pill: 'OPERATIONS & STAFF',
      title: 'Clear repair workflows and staff accountability',
      bullets: [
        'Track repair tickets from Open to Assigned, In Progress, and Resolved',
        'Keep a shared directory of plumbers, electricians, and lift technicians',
        'Receive instant Owner alerts whenever staff delete or void a record',
      ],
    },
    resCard: {
      pill: 'RESIDENT PORTAL',
      title: 'Self-service for every flat on phone or laptop',
      bullets: [
        'Residents join with your private Building Join Code & QR (e.g. HB-AZIZUL)',
        'Check monthly rent, utility breakdown, and meter reading history anytime',
        'Download official PDF invoices, money receipts, and tenancy agreements',
      ],
      cta: 'Try Resident Join',
    },
    gridTitle: 'All features at a glance',
    gridSub: 'Twelve practical tools built for everyday residential building management.',
    cards: [
      {
        icon: Receipt,
        title: 'Rent & Utility Bills',
        desc: 'Generate monthly flat rent, gas, water, and service charge bills in one click.',
      },
      {
        icon: Gauge,
        title: 'Metered Electricity',
        desc: 'Record monthly meter readings with automatic unit consumption and cost calculation.',
      },
      {
        icon: TrendingUp,
        title: 'Income & Expenses',
        desc: 'Track collected rent, pending dues, and building expenses with clear profit summaries.',
      },
      {
        icon: Wrench,
        title: 'Maintenance Tracking',
        desc: 'Manage tenant repair requests from submission to resolution with photo updates.',
      },
      {
        icon: MessageSquareWarning,
        title: 'Complaints Desk',
        desc: 'Every resident complaint stays tracked and documented until management resolves it.',
      },
      {
        icon: PhoneCall,
        title: 'Mechanics Directory',
        desc: 'Keep trusted plumbers, electricians, and technicians organized with direct call links.',
      },
      {
        icon: UserCheck,
        title: 'Staff & Permissions',
        desc: 'Add managers and maintenance staff with tailored access to only what they need.',
      },
      {
        icon: ShieldAlert,
        title: 'Deletion Audit Trail',
        desc: 'Owners receive instant alerts and full snapshots if any staff deletes or voids a record.',
      },
      {
        icon: QrCode,
        title: 'Resident Portal & QR',
        desc: 'Tenants join using your private building code or QR to check bills and meter history.',
      },
      {
        icon: FileText,
        title: 'Official PDF Documents',
        desc: 'Download clean monthly invoices, money receipts, tenancy agreements, and move-out settlements.',
      },
      {
        icon: FileCheck,
        title: 'Leases & Deposits',
        desc: 'Handle move-ins, advance rent, security deposits, and automated final move-out settlements.',
      },
      {
        icon: Bell,
        title: 'Notices & Alerts',
        desc: 'Publish building-wide notices and send instant in-app updates for bills and repairs.',
      },
    ],
    ctaTitle: 'Ready to get started?',
    ctaSub: 'View our Half-Yearly and Yearly plans or speak with our Dhaka onboarding team.',
    pricingBtn: 'View Pricing',
    contactBtn: 'Contact Us',
  },
  bn: {
    bannerPill: 'সুবিধাসমূহ',
    bannerTitle: 'আপনার ভবন পরিচালনার সবকিছু এক জায়গায়',
    bannerSub: 'ভবন মালিক, ম্যানেজার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়াদের জন্য একটি সমন্বিত প্ল্যাটফর্ম।',
    anchors: [
      { id: 'billing', label: 'বিল ও বকেয়া' },
      { id: 'operations', label: 'অপারেশনস' },
      { id: 'residents', label: 'ভাড়াটিয়া পোর্টাল' },
      { id: 'all-features', label: 'সব ফিচার' },
    ],
    showcasePill: 'ভাড়া ও ইউটিলিটি বিলিং',
    showcaseTitle: 'প্রতিটি ফ্ল্যাটের মাসিক বিল একসাথে তৈরি করুন',
    showcaseDesc:
      'একবার ফিক্সড চার্জ ও মিটারের হার সেট করুন। প্রতি মাসে সবার বিল একসাথে তৈরি করুন, আংশিক বা পূর্ণ পেমেন্ট লিখুন এবং বকেয়ার হিসাব দেখুন।',
    tabs: [
      { id: 'bill_types', label: 'বিলের ধরন', icon: ListChecks },
      { id: 'meter_readings', label: 'মিটার রিডিং', icon: Gauge },
      { id: 'invoices', label: 'মাসিক ইনভয়েস', icon: Receipt },
      { id: 'due_list', label: 'বকেয়া তালিকা', icon: FileText },
      { id: 'payments', label: 'পেমেন্ট এন্ট্রি', icon: CreditCard },
    ],
    opsCard: {
      pill: 'মেরামত ও স্টাফ',
      title: 'স্বচ্ছ মেরামত ট্র্যাকিং ও স্টাফ জবাবদিহিতা',
      bullets: [
        'মেরামতের কাজ Open থেকে Assigned, In Progress এবং Resolved পর্যন্ত অনুসরণ করুন',
        'প্লাম্বার, ইলেকট্রিশিয়ান ও লিফট টেকনিশিয়ানদের নম্বর এক জায়গায় রাখুন',
        'কোনো স্টাফ রেকর্ড মুছলে বা বাতিল করলে মালিক সাথে সাথে সতর্কবার্তা পাবেন',
      ],
    },
    resCard: {
      pill: 'ভাড়াটিয়া পোর্টাল',
      title: 'মোবাইল বা ল্যাপটপ থেকে ভাড়াটিয়াদের সহজ পোর্টাল',
      bullets: [
        'ভবনের জয়েন কোড ও QR (যেমন HB-AZIZUL) দিয়ে সহজেই যুক্ত হন',
        'যেকোনো সময় মাসিক ভাড়া, ইউটিলিটি বিল ও মিটারের ইতিহাস দেখুন',
        'অফিসিয়াল PDF ইনভয়েস, মানি রসিদ ও ভাড়া চুক্তি ডাউনলোড করুন',
      ],
      cta: 'ভাড়াটিয়া জয়েন দেখুন',
    },
    gridTitle: 'এক নজরে সব ফিচার',
    gridSub: 'আবাসিক ভবন পরিচালনার প্রতিদিনের কাজের জন্য ১২টি কার্যকর সুবিধা।',
    cards: [
      {
        icon: Receipt,
        title: 'ভাড়া ও ইউটিলিটি বিল',
        desc: 'এক ক্লিকে ফ্ল্যাট ভাড়া, গ্যাস, পানি ও সার্ভিস চার্জের মাসিক বিল তৈরি করুন।',
      },
      {
        icon: Gauge,
        title: 'মিটারভিত্তিক বিদ্যুৎ বিল',
        desc: 'মাসিক মিটার রিডিং লিখুন এবং স্বয়ংক্রিয়ভাবে ব্যবহৃত ইউনিট ও বিল হিসাব করুন।',
      },
      {
        icon: TrendingUp,
        title: 'আয় ও ব্যয়ের হিসাব',
        desc: 'আদায় করা ভাড়া, বকেয়া ও ভবনের খরচ দেখুন পরিষ্কার লাভ-ক্ষতির সারসংক্ষেপসহ।',
      },
      {
        icon: Wrench,
        title: 'মেরামত পরিচালনা',
        desc: 'ভাড়াটিয়ার মেরামত অনুরোধ জমা দেওয়া থেকে সমাধান পর্যন্ত ছবিসহ অনুসরণ করুন।',
      },
      {
        icon: MessageSquareWarning,
        title: 'অভিযোগ ব্যবস্থাপনা',
        desc: 'ভাড়াটিয়াদের প্রতিটি অভিযোগ সমাধান না হওয়া পর্যন্ত নথিভুক্ত ও ট্র্যাক করা থাকে।',
      },
      {
        icon: PhoneCall,
        title: 'মিস্ত্রি ডিরেক্টরি',
        desc: 'বিশ্বস্ত প্লাম্বার, ইলেকট্রিশিয়ান ও টেকনিশিয়ানদের নম্বর সরাসরি কল লিংকসহ গুছিয়ে রাখুন।',
      },
      {
        icon: UserCheck,
        title: 'স্টাফ ও পারমিশন',
        desc: 'ম্যানেজার ও মেইনটেন্যান্স স্টাফদের জন্য কাজের প্রয়োজন অনুযায়ী আলাদা অ্যাক্সেস দিন।',
      },
      {
        icon: ShieldAlert,
        title: 'ডিলিট অডিট লগ',
        desc: 'কোনো স্টাফ রেকর্ড মুছলে বা বাতিল করলে মালিক সাথে সাথে পূর্ণ বিবরণসহ অ্যালার্ট পাবেন।',
      },
      {
        icon: QrCode,
        title: 'ভাড়াটিয়া পোর্টাল ও QR',
        desc: 'ভবনের কোড বা QR দিয়ে ভাড়াটিয়ারা নিজেরাই বিল ও মিটারের ইতিহাস দেখতে পারবেন।',
      },
      {
        icon: FileText,
        title: 'অফিসিয়াল PDF ডকুমেন্ট',
        desc: 'মাসিক ইনভয়েস, মানি রসিদ, ভাড়া চুক্তি ও চূড়ান্ত হিসাবের পরিষ্কার PDF ডাউনলোড করুন।',
      },
      {
        icon: FileCheck,
        title: 'চুক্তি ও জামানত',
        desc: 'মুভ-ইন, অগ্রিম ভাড়া, সিকিউরিটি ডিপোজিট ও মুভ-আউট হিসাব স্বয়ংক্রিয়ভাবে সমন্বয় করুন।',
      },
      {
        icon: Bell,
        title: 'নোটিশ ও সতর্কবার্তা',
        desc: 'ভবনের সবার জন্য নোটিশ প্রকাশ করুন এবং বিল ও মেরামতের তাৎক্ষণিক আপডেট পাঠান।',
      },
    ],
    ctaTitle: 'শুরু করতে প্রস্তুত?',
    ctaSub: 'আমাদের ষাণ্মাসিক ও বাৎসরিক প্যাকেজ দেখুন অথবা আমাদের ঢাকা টিমের সাথে কথা বলুন।',
    pricingBtn: 'প্যাকেজ দেখুন',
    contactBtn: 'যোগাযোগ করুন',
  },
};

export default function FeaturesPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = FEATURES_COPY[lang];
  const [activeTab, setActiveTab] = useState('invoices');

  const preview = TAB_PREVIEWS[activeTab] || TAB_PREVIEWS.invoices;

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white">
      {/* 1. Dark Top Banner */}
      <section className="bg-[#0E2620] text-white py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#D9F99D]">
            {t.bannerPill}
          </span>
          <h1 className="text-[32px] sm:text-[42px] lg:text-[46px] font-bold tracking-tight leading-tight max-w-2xl">
            {t.bannerTitle}
          </h1>
          <p className="text-[16px] text-[#D1E5E4] max-w-xl leading-relaxed">{t.bannerSub}</p>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {t.anchors.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => scrollToSection(a.id)}
                className="rounded-full border border-white/25 px-4 py-1.5 text-[13px] font-medium text-white/90 hover:bg-white/10 transition-colors"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Interactive Feature Showcase */}
      <section id="billing" className="bg-[#F8FAFC] py-16 lg:py-20 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 5-Tab Column */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-block rounded-full bg-[#E4FA94] px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#0B0F19] border-0">
              {t.showcasePill}
            </span>
            <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0F172A] leading-snug">
              {t.showcaseTitle}
            </h2>
            <p className="text-[14.5px] text-[#475569] leading-relaxed">{t.showcaseDesc}</p>

            <div className="space-y-2.5 pt-2">
              {t.tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[14px] font-semibold transition-all ${
                      isActive
                        ? 'bg-[#0E2620] border-[#0E2620] text-white shadow-sm'
                        : 'bg-white border-[#E5E7EB] text-[#0F172A] hover:border-[#0F766E]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-[#0F766E]'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Live Preview Table Card */}
          <div className="lg:col-span-7 lg:pt-12">
            <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-md p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <h3 className="text-[15.5px] font-bold text-[#0F172A]">{preview.title}</h3>
                <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-[12px] text-[#475569]">
                  <Search className="h-3.5 w-3.5" />
                  <span>{preview.searchPlaceholder}</span>
                </div>
              </div>

              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                      {preview.columns.map((col) => (
                        <th key={col} className="py-2.5 pr-3">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[12.5px] text-[#334155]">
                    {preview.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F8FAFC]/70">
                        {row.map((cell, cIdx) => {
                          const isStatus = cIdx === row.length - 1;
                          const badgeClass = STATUS_BADGE[cell];
                          return (
                            <td key={cIdx} className="py-3 pr-3 whitespace-nowrap">
                              {isStatus && badgeClass ? (
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                                >
                                  {cell}
                                </span>
                              ) : (
                                <span
                                  className={
                                    cIdx === 1
                                      ? 'font-mono font-medium text-[#0F766E]'
                                      : cIdx === 2
                                      ? 'font-semibold text-[#0F172A]'
                                      : 'tabular-nums'
                                  }
                                >
                                  {cell}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Operations & Resident Portal Highlights */}
      <section
        id="operations"
        className="bg-white border-t border-[#E5E7EB] py-16 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-6 sm:p-8 space-y-4">
            <span className="inline-block rounded-full bg-[#E6F4F1] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
              {t.opsCard.pill}
            </span>
            <h3 className="text-[22px] font-bold text-[#0F172A] leading-snug">
              {t.opsCard.title}
            </h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#334155]">
              {t.opsCard.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-[#0F766E] shrink-0 mt-1" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            id="residents"
            className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-6 sm:p-8 space-y-4 scroll-mt-16"
          >
            <span className="inline-block rounded-full bg-[#E6F4F1] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
              {t.resCard.pill}
            </span>
            <h3 className="text-[22px] font-bold text-[#0F172A] leading-snug">
              {t.resCard.title}
            </h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#334155]">
              {t.resCard.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-[#0F766E] shrink-0 mt-1" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="pt-1">
              <Link
                to="/w/md-azizul-haques-workspace/register"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0F766E] hover:text-[#0E2620]"
              >
                {t.resCard.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. All Features at a Glance (12-Card 4-Column Grid) */}
      <section
        id="all-features"
        className="bg-white border-t border-[#E5E7EB] py-16 lg:py-20 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0F172A] tracking-tight">
              {t.gridTitle}
            </h2>
            <p className="text-[15px] text-[#475569]">{t.gridSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-[0_2px_10px_-3px_rgba(18,59,54,0.06)] transition-all duration-200 hover:border-[#0F766E] hover:shadow-[0_10px_28px_-6px_rgba(18,59,54,0.12)] group"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] text-[#0F172A] flex items-center justify-center transition-colors group-hover:bg-[#0E2620] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-[16px] font-bold text-[#0F172A] mt-5">{card.title}</h3>
                  <p className="text-[14px] text-[#475569] leading-relaxed mt-2">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="bg-[#F8FAFC] border-t border-[#E5E7EB] py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A]">{t.ctaTitle}</h2>
          <p className="text-[15px] text-[#475569] max-w-xl mx-auto">{t.ctaSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14px] font-semibold transition-colors"
            >
              {t.pricingBtn}
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#0E2620] hover:bg-[#173B32] text-white text-[14px] font-semibold transition-colors"
            >
              {t.contactBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
