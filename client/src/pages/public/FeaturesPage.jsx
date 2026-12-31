import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Icons8Icon } from '@/components/common/Icons8Icon';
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
  Smartphone,
  TrendingUp,
  UserCheck,
  Wrench,
} from 'lucide-react';

const STATUS_BADGE = {
  Paid: 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]',
  Active: 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]',
  Entered: 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]',
  Partial: 'bg-amber-50 text-amber-800 border-amber-200',
  Unpaid: 'bg-sky-50 text-sky-800 border-sky-200',
  Pending: 'bg-sky-50 text-sky-800 border-sky-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
};

const FEATURE_CARD_ICONS = [
  { name: 'bill', fallback: Receipt },
  { name: 'electricity', fallback: Gauge },
  { name: 'combo-chart', fallback: TrendingUp },
  { name: 'maintenance', fallback: Wrench },
  { name: 'speech-bubble-with-dots', fallback: MessageSquareWarning },
  { name: 'phone', fallback: PhoneCall },
  { name: 'user-shield', fallback: UserCheck },
  { name: 'security-checked', fallback: ShieldAlert },
  { name: 'qr-code', fallback: QrCode },
  { name: 'pdf', fallback: FileText },
  { name: 'contract', fallback: FileCheck },
  { name: 'appointment-reminders', fallback: Bell },
];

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
    columns: ['INVOICE NO', 'FLAT', 'PERIOD', 'TOTAL', 'DUE', 'STATUS'],
    rows: [
      ['INV-202612-0181', 'A-101', 'Dec 2026', '৳32,680', '৳0', 'Paid'],
      ['INV-202612-0182', 'A-102', 'Dec 2026', '৳28,450', '৳13,450', 'Partial'],
      ['INV-202612-0183', 'B-201', 'Dec 2026', '৳34,120', '৳34,120', 'Unpaid'],
      ['INV-202612-0184', 'B-202', 'Dec 2026', '৳26,900', '৳0', 'Paid'],
      ['INV-202611-0144', 'C-301', 'Nov 2026', '৳25,500', '৳25,500', 'Overdue'],
    ],
  },
  due_list: {
    title: 'Due List',
    searchPlaceholder: 'Search pending flat',
    columns: ['FLAT', 'TENANT', 'OLDEST DUE', 'TOTAL DUE', 'STATUS'],
    rows: [
      ['B-201', 'Tariqul Islam', 'Dec 2026', '৳34,120', 'Unpaid'],
      ['C-301', 'Farhana Yasmin', 'Nov 2026', '৳25,500', 'Overdue'],
      ['A-102', 'Mahmudul Hasan', 'Dec 2026', '৳13,450', 'Partial'],
      ['D-402', 'Kamrul Ahsan', 'Dec 2026', '৳22,800', 'Unpaid'],
    ],
  },
  payments: {
    title: 'Payment Entry',
    searchPlaceholder: 'Search receipt or flat',
    columns: ['RECEIPT NO', 'FLAT', 'METHOD', 'AMOUNT', 'STATUS'],
    rows: [
      ['REC-202612-0041', 'A-101', 'bKash', '৳32,680', 'Paid'],
      ['REC-202612-0042', 'B-202', 'Bank', '৳26,900', 'Paid'],
      ['REC-202612-0043', 'A-102', 'Cash', '৳15,000', 'Partial'],
      ['REC-202612-0044', 'D-401', 'Nagad', '৳29,500', 'Paid'],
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
      pill: 'REPAIRS & STAFF',
      title: 'Track building repairs and caretaker activity clearly',
      bullets: [
        'Follow every flat repair request from Open to Assigned, In Progress, and Resolved',
        'Keep one shared contact list for plumbers, electricians, and lift technicians',
        'Get instant owner alerts whenever a manager or staff member deletes a payment or bill',
      ],
    },
    resCard: {
      pill: 'TENANT PORTAL',
      title: 'Tenants check bills and submit repairs from their phone',
      bullets: [
        'Residents join with your private Building Join Code & QR (e.g. HB-AZIZUL)',
        'View monthly rent, service charge, gas, water, and electricity meter units anytime',
        'Download printable PDF invoices, money receipts, and flat lease agreements',
      ],
      cta: 'Try Resident Join',
    },
    gridTitle: 'All features at a glance',
    gridSub: 'Twelve practical tools built for everyday residential building management.',
    cards: [
      {
        title: 'Rent & Utility Bills',
        desc: 'Generate monthly flat rent, gas, water, and service charge bills in one click.',
      },
      {
        title: 'Metered Electricity',
        desc: 'Record monthly meter readings with automatic unit consumption and cost calculation.',
      },
      {
        title: 'Income & Expenses',
        desc: 'Track collected rent, pending dues, and building expenses with clear profit summaries.',
      },
      {
        title: 'Maintenance Tracking',
        desc: 'Manage tenant repair requests from submission to resolution with photo updates.',
      },
      {
        title: 'Complaints Desk',
        desc: 'Every resident complaint stays tracked and documented until management resolves it.',
      },
      {
        title: 'Mechanics Directory',
        desc: 'Keep trusted plumbers, electricians, and technicians organized with direct call links.',
      },
      {
        title: 'Staff & Permissions',
        desc: 'Add managers and maintenance staff with tailored access to only what they need.',
      },
      {
        title: 'Deletion Audit Trail',
        desc: 'Owners receive instant alerts and full snapshots if any staff deletes or voids a record.',
      },
      {
        title: 'Resident Portal & QR',
        desc: 'Tenants join using your private building code or QR to check bills and meter history.',
      },
      {
        title: 'Official PDF Documents',
        desc: 'Download clean monthly invoices, money receipts, tenancy agreements, and move-out settlements.',
      },
      {
        title: 'Leases & Deposits',
        desc: 'Handle move-ins, advance rent, security deposits, and automated final move-out settlements.',
      },
      {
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
    bannerTitle: 'আপনার ভবন পরিচালনার সবকিছু এক জায়গায়',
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
        title: 'ভাড়া ও ইউটিলিটি বিল',
        desc: 'এক ক্লিকে ফ্ল্যাট ভাড়া, গ্যাস, পানি ও সার্ভিস চার্জের মাসিক বিল তৈরি করুন।',
      },
      {
        title: 'মিটারভিত্তিক বিদ্যুৎ বিল',
        desc: 'মাসিক মিটার রিডিং লিখুন এবং স্বয়ংক্রিয়ভাবে ব্যবহৃত ইউনিট ও বিল হিসাব করুন।',
      },
      {
        title: 'আয় ও ব্যয়ের হিসাব',
        desc: 'আদায় করা ভাড়া, বকেয়া ও ভবনের খরচ দেখুন পরিষ্কার লাভ-ক্ষতির সারসংক্ষেপসহ।',
      },
      {
        title: 'মেরামত পরিচালনা',
        desc: 'ভাড়াটিয়ার মেরামত অনুরোধ জমা দেওয়া থেকে সমাধান পর্যন্ত ছবিসহ অনুসরণ করুন।',
      },
      {
        title: 'অভিযোগ ব্যবস্থাপনা',
        desc: 'ভাড়াটিয়াদের প্রতিটি অভিযোগ সমাধান না হওয়া পর্যন্ত নথিভুক্ত ও ট্র্যাক করা থাকে।',
      },
      {
        title: 'মিস্ত্রি ডিরেক্টরি',
        desc: 'বিশ্বস্ত প্লাম্বার, ইলেকট্রিশিয়ান ও টেকনিশিয়ানদের নম্বর সরাসরি কল লিংকসহ গুছিয়ে রাখুন।',
      },
      {
        title: 'স্টাফ ও পারমিশন',
        desc: 'ম্যানেজার ও মেইনটেন্যান্স স্টাফদের জন্য কাজের প্রয়োজন অনুযায়ী আলাদা অ্যাক্সেস দিন।',
      },
      {
        title: 'ডিলিট অডিট লগ',
        desc: 'কোনো স্টাফ রেকর্ড মুছলে বা বাতিল করলে মালিক সাথে সাথে পূর্ণ বিবরণসহ অ্যালার্ট পাবেন।',
      },
      {
        title: 'ভাড়াটিয়া পোর্টাল ও QR',
        desc: 'ভবনের কোড বা QR দিয়ে ভাড়াটিয়ারা নিজেরাই বিল ও মিটারের ইতিহাস দেখতে পারবেন।',
      },
      {
        title: 'অফিসিয়াল PDF ডকুমেন্ট',
        desc: 'মাসিক ইনভয়েস, মানি রসিদ, ভাড়া চুক্তি ও চূড়ান্ত হিসাবের পরিষ্কার PDF ডাউনলোড করুন।',
      },
      {
        title: 'চুক্তি ও জামানত',
        desc: 'মুভ-ইন, অগ্রিম ভাড়া, সিকিউরিটি ডিপোজিট ও মুভ-আউট হিসাব স্বয়ংক্রিয়ভাবে সমন্বয় করুন।',
      },
      {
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
  const [previewQuery, setPreviewQuery] = useState('');

  const preview = TAB_PREVIEWS[activeTab] || TAB_PREVIEWS.invoices;
  const filteredRows = preview.rows.filter((row) => {
    const q = previewQuery.trim().toLowerCase();
    if (!q) return true;
    return row.some((cell) => String(cell).toLowerCase().includes(q));
  });

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white">
      {/* 1. Executive Forest Architectural Banner */}
      <section className="bg-gradient-to-br from-[#0C2522] via-[#123B36] to-[#1B5149] text-white py-16 lg:py-20 border-b border-[#A9CDB8]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#A9CDB8]">
            {t.bannerPill}
          </p>
          <h1 className="text-[34px] sm:text-[44px] lg:text-[48px] font-extrabold font-display tracking-[-0.03em] leading-[1.1] max-w-2xl">
            {t.bannerTitle}
          </h1>
          <p className="text-[16px] text-[#D8E7E1] max-w-xl leading-relaxed">{t.bannerSub}</p>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {t.anchors.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => scrollToSection(a.id)}
                className="rounded-xl border border-[#A9CDB8]/30 bg-white/[0.06] px-4 py-2 text-[13px] font-medium text-[#E4EEEA] hover:bg-white/15 hover:text-white hover:border-[#A9CDB8]/60 transition-all"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Interactive Feature Showcase */}
      <section id="billing" className="bg-[#F7FAF8] py-16 lg:py-20 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 5-Tab Column */}
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
              {t.showcasePill}
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em] leading-[1.18]">
              {t.showcaseTitle}
            </h2>
            <p className="text-[15px] text-[#425B57] leading-relaxed">{t.showcaseDesc}</p>

            <div className="space-y-2 pt-2">
              {t.tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPreviewQuery('');
                    }}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-[14px] font-semibold transition-all ${
                      isActive
                        ? 'bg-[#123B36] border-[#123B36] text-white shadow-sm'
                        : 'bg-white border-[#D8E5DF] text-[#123B36] hover:border-[#A9CDB8] hover:bg-[#E4EEEA]/50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#A9CDB8]' : 'text-[#3E8E7E]'
                        }`}
                      />
                      <span>{tab.label}</span>
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-opacity ${
                        isActive ? 'opacity-100 text-[#A9CDB8]' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Live Preview Table Card */}
          <div className="lg:col-span-7 lg:pt-10">
            <div className="bg-white rounded-2xl border border-[#D8E5DF] shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E5DF] flex flex-wrap items-center justify-between gap-3 bg-[#F7FAF8]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3E8E7E]" />
                  <h3 className="text-[15px] font-bold font-display text-[#123B36]">
                    {preview.title}
                  </h3>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="h-3.5 w-3.5 text-[#5F7B75] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={previewQuery}
                    onChange={(e) => setPreviewQuery(e.target.value)}
                    placeholder={preview.searchPlaceholder}
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#D8E5DF] bg-white text-[12px] text-[#0C2522] placeholder:text-[#6B857F] focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F2F7F5] border-b border-[#D8E5DF] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#425B57]">
                      {preview.columns.map((col, idx) => (
                        <th
                          key={col}
                          className={`py-3 px-3.5 whitespace-nowrap first:pl-5 last:pr-5 ${
                            idx === preview.columns.length - 1 ? 'text-right' : ''
                          }`}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4EEEA] text-[12.5px] text-[#2F4844]">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={preview.columns.length}
                          className="py-8 px-5 text-center text-[#5F7B75]"
                        >
                          No matching rows for &ldquo;{previewQuery}&rdquo;.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#F7FAF8] transition-colors">
                          {row.map((cell, cIdx) => {
                            const isStatus = cIdx === row.length - 1;
                            const badgeClass = STATUS_BADGE[cell];
                            return (
                              <td
                                key={cIdx}
                                className={`py-3 px-3.5 whitespace-nowrap first:pl-5 last:pr-5 ${
                                  isStatus ? 'text-right' : ''
                                }`}
                              >
                                {isStatus && badgeClass ? (
                                  <span
                                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                                  >
                                    {cell}
                                  </span>
                                ) : (
                                  <span
                                    className={
                                      cIdx === 0
                                        ? 'font-mono font-semibold text-[#3E8E7E]'
                                        : cIdx === 1
                                        ? 'font-semibold text-[#123B36]'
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
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Operations & Resident Portal Highlights with Icons8 Fluency */}
      <section
        id="operations"
        className="bg-white border-t border-[#D8E5DF] py-16 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#D8E5DF] bg-[#F7FAF8] p-7 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#E4EEEA] border border-[#C8DDD3] flex items-center justify-center shrink-0">
                <Icons8Icon
                  name="maintenance"
                  size={28}
                  fallback={Wrench}
                  fallbackClassName="h-5 w-5 text-[#123B36]"
                />
              </div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
                {t.opsCard.pill}
              </p>
            </div>
            <h3 className="text-[22px] font-bold font-display text-[#123B36] tracking-[-0.015em] leading-snug">
              {t.opsCard.title}
            </h3>
            <ul className="space-y-3 text-[14.5px] text-[#2F4844]">
              {t.opsCard.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span className="h-5 w-5 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] text-[#123B36] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            id="residents"
            className="rounded-2xl border border-[#D8E5DF] bg-[#F7FAF8] p-7 sm:p-8 space-y-4 scroll-mt-16"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#E4EEEA] border border-[#C8DDD3] flex items-center justify-center shrink-0">
                <Icons8Icon
                  name="smartphone"
                  size={28}
                  fallback={Smartphone}
                  fallbackClassName="h-5 w-5 text-[#123B36]"
                />
              </div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#3E8E7E]">
                {t.resCard.pill}
              </p>
            </div>
            <h3 className="text-[22px] font-bold font-display text-[#123B36] tracking-[-0.015em] leading-snug">
              {t.resCard.title}
            </h3>
            <ul className="space-y-3 text-[14.5px] text-[#2F4844]">
              {t.resCard.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3">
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
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#123B36] hover:text-[#3E8E7E] group"
              >
                {t.resCard.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. All Features at a Glance (12-Card 4-Column Grid with Icons8 Fluency) */}
      <section
        id="all-features"
        className="bg-white border-t border-[#D8E5DF] py-16 lg:py-20 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
              {t.gridTitle}
            </h2>
            <p className="text-[15.5px] text-[#425B57]">{t.gridSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.cards.map((card, idx) => {
              const iconCfg = FEATURE_CARD_ICONS[idx] || { name: 'apartment', fallback: Receipt };
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-[#D8E5DF] p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A9CDB8] hover:shadow-card-hover group"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#E4EEEA] border border-[#C8DDD3] flex items-center justify-center transition-colors group-hover:bg-[#DCEAE4]">
                    <Icons8Icon
                      name={iconCfg.name}
                      size={28}
                      fallback={iconCfg.fallback}
                      fallbackClassName="h-5 w-5 text-[#123B36]"
                    />
                  </div>
                  <h3 className="text-[16px] font-bold font-display text-[#123B36] mt-5">
                    {card.title}
                  </h3>
                  <p className="text-[13.5px] text-[#425B57] leading-relaxed mt-2">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="bg-[#F7FAF8] border-t border-[#D8E5DF] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-[26px] sm:text-[30px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
            {t.ctaTitle}
          </h2>
          <p className="text-[15px] text-[#425B57] max-w-xl mx-auto">{t.ctaSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#C8DDD3] bg-white hover:bg-[#E4EEEA] text-[#123B36] text-[14px] font-semibold shadow-sm transition-colors"
            >
              {t.pricingBtn}
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[14px] font-semibold shadow-sm transition-all"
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
