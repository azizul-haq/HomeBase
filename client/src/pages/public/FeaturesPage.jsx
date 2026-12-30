import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  FileCheck,
  FileText,
  Gauge,
  MessageSquareWarning,
  PhoneCall,
  QrCode,
  Receipt,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Wrench,
} from 'lucide-react';

const FEATURES_COPY = {
  en: {
    title: 'All features at a glance',
    sub: 'Everything you need to run residential buildings, billing, staff, and resident communication in one place.',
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
    title: 'এক নজরে সব ফিচার',
    sub: 'আবাসিক ভবন পরিচালনা, মাসিক বিল, স্টাফ নিয়ন্ত্রণ এবং ভাড়াটিয়া যোগাযোগের সব সুবিধা এক জায়গায়।',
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

  return (
    <div className="bg-[#F8FAFC]">
      {/* Header */}
      <section className="bg-white py-16 lg:py-20 border-b border-[#E2E8F0]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h1 className="text-[32px] sm:text-[42px] font-bold tracking-tight text-[#0F172A] leading-tight">
            {t.title}
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#475569] leading-relaxed">{t.sub}</p>
        </div>
      </section>

      {/* Bariseba-Style 4-Column Feature Grid */}
      <section className="py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs transition-all duration-200 hover:border-[#147A6E]/50 hover:shadow-md group"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#E6F4F1] text-[#147A6E] flex items-center justify-center transition-colors group-hover:bg-[#147A6E] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-[16px] font-bold text-[#0F172A] mt-5">{card.title}</h2>
                  <p className="text-[14px] text-[#475569] leading-relaxed mt-2">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Bottom CTA Strip */}
      <section className="bg-white border-t border-[#E2E8F0] py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A]">{t.ctaTitle}</h2>
          <p className="text-[15px] text-[#475569] max-w-xl mx-auto">{t.ctaSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14px] font-semibold transition-colors"
            >
              {t.pricingBtn}
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors"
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
