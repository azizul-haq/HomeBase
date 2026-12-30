import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Building2, Check, Smartphone, Wrench } from 'lucide-react';

const FEATURES_COPY = {
  en: {
    title: 'Everything you need to run residential buildings calmly',
    sub: 'Built for apartment owners, property managers, maintenance staff, and residents in Bangladesh.',
    groups: [
      {
        badge: 'For Property Owners',
        icon: Building2,
        title: 'Full clarity over buildings, rent, and expenses',
        desc: 'Replace scattered notebooks and spreadsheets with organized records for every flat and every taka.',
        items: [
          'Organize multiple buildings, floors, and flats with live vacant vs. occupied status',
          'Calculate monthly rent, service charges, and metered utility bills in one click',
          'Download official PDF invoices, money receipts, tenancy agreements, and move-out settlements',
          'Track building expenses, security deposits, and net monthly income clearly',
          'Receive instant alerts if a staff member deletes or cancels a record',
        ],
      },
      {
        badge: 'For Managers & Technicians',
        icon: Wrench,
        title: 'Delegate daily work without losing control',
        desc: 'Give your manager and field staff only the tools they need for their day-to-day responsibilities.',
        items: [
          'Property managers handle meter readings, monthly bills, rent collection, and notices',
          'Maintenance staff view repair requests, tenant photos, and technician contacts',
          'Keep sensitive owner reports and financial summaries private from field staff',
          'Store a shared directory of trusted plumbers, electricians, and lift technicians',
        ],
      },
      {
        badge: 'For Residents',
        icon: Smartphone,
        title: 'A simple, transparent portal for every flat',
        desc: 'Residents stay informed without needing to call or message for every bill or repair update.',
        items: [
          'Join a building in minutes using a private Building Code or QR from the owner',
          'View active lease terms, advance rent, security deposit, and monthly meter units',
          'Download monthly rent bills and official PDF receipts anytime from mobile',
          'Submit photo-attached repair requests and follow progress step by step',
        ],
      },
    ],
    ctaTitle: 'Ready to simplify your building management?',
    ctaSub: 'View our transparent Half-Yearly and Yearly plans or request a quick setup walkthrough.',
    pricingBtn: 'View Pricing',
    contactBtn: 'Request Setup',
  },
  bn: {
    title: 'আবাসিক ভবন পরিচালনার জন্য প্রয়োজনীয় সবকিছু',
    sub: 'বাংলাদেশের ভবন মালিক, ম্যানেজার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়াদের জন্য সহজ ও গুছানো ব্যবস্থা।',
    groups: [
      {
        badge: 'ভবন মালিকদের জন্য',
        icon: Building2,
        title: 'ভবন, ভাড়া ও খরচের পরিষ্কার হিসাব',
        desc: 'খাতা বা এক্সেল শিটের বদলে প্রতিটি ফ্ল্যাট ও প্রতিটি টাকার হিসাব গুছিয়ে রাখুন।',
        items: [
          'একাধিক ভবন, ফ্লোর ও ফ্ল্যাটের খালি বা ভাড়া থাকা অবস্থা এক নজরে দেখুন',
          'মাসিক ভাড়া, সার্ভিস চার্জ ও মিটারভিত্তিক ইউটিলিটি বিল এক ক্লিকে তৈরি করুন',
          'অফিসিয়াল PDF ইনভয়েস, মানি রসিদ, ভাড়া চুক্তি ও চূড়ান্ত হিসাব ডাউনলোড করুন',
          'ভবনের খরচ, জামানত এবং মাসিক নিট আয় সহজেই পর্যবেক্ষণ করুন',
          'কোনো স্টাফ রেকর্ড মুছলে বা বাতিল করলে সাথে সাথে সতর্কবার্তা পান',
        ],
      },
      {
        badge: 'ম্যানেজার ও মিস্ত্রিদের জন্য',
        icon: Wrench,
        title: 'নিয়ন্ত্রণ রেখেই দৈনন্দিন কাজের দায়িত্ব দিন',
        desc: 'ম্যানেজার ও ফিল্ড স্টাফকে শুধু তাদের কাজের জন্য প্রয়োজনীয় অংশটুকু ব্যবহারের সুযোগ দিন।',
        items: [
          'ম্যানেজাররা মিটার রিডিং, মাসিক বিল, ভাড়া আদায় ও নোটিশ পরিচালনা করতে পারবেন',
          'মেইনটেন্যান্স স্টাফ মেরামতের অনুরোধ, ছবি ও মিস্ত্রির নম্বর দেখতে পারবেন',
          'মালিকের সংবেদনশীল আর্থিক রিপোর্ট ও লাইসেন্স তথ্য স্টাফদের থেকে আলাদা রাখুন',
          'প্লাম্বার, ইলেকট্রিশিয়ান ও লিফট টেকনিশিয়ানদের ডিরেক্টরি সংরক্ষণ করুন',
        ],
      },
      {
        badge: 'ভাড়াটিয়াদের জন্য',
        icon: Smartphone,
        title: 'প্রতিটি ফ্ল্যাটের জন্য সহজ ও স্বচ্ছ পোর্টাল',
        desc: 'বিল বা মেরামতের আপডেটের জন্য বারবার ফোন বা মেসেজ করার প্রয়োজন নেই।',
        items: [
          'মালিকের দেওয়া ভবন কোড বা QR দিয়ে কয়েক মিনিটেই যুক্ত হন',
          'চুক্তির শর্ত, অগ্রিম ভাড়া, জামানত ও প্রতি মাসের মিটার ইউনিট দেখুন',
          'মোবাইল থেকেই মাসিক বিল ও অফিসিয়াল PDF রসিদ ডাউনলোড করুন',
          'ছবিসহ মেরামতের অনুরোধ পাঠান এবং কাজের অগ্রগতি দেখুন',
        ],
      },
    ],
    ctaTitle: 'আপনার ভবন পরিচালনা সহজ করতে প্রস্তুত?',
    ctaSub: 'আমাদের ষাণ্মাসিক ও বাৎসরিক প্যাকেজ দেখুন অথবা সেটআপের জন্য যোগাযোগ করুন।',
    pricingBtn: 'প্যাকেজ দেখুন',
    contactBtn: 'সেটআপ অনুরোধ',
  },
};

export default function FeaturesPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = FEATURES_COPY[lang];

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="py-16 lg:py-20 border-b border-[#E2E8F0]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-[#0F172A] leading-tight">
            {t.title}
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#475569] leading-relaxed max-w-2xl mx-auto">
            {t.sub}
          </p>
        </div>
      </section>

      {/* Role-Based Feature Groups */}
      <section className="py-16 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
          {t.groups.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.badge}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                <div className="lg:col-span-5 space-y-3">
                  <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#147A6E]">
                    <Icon className="h-4 w-4" />
                    <span>{group.badge}</span>
                  </div>
                  <h2 className="text-[22px] sm:text-[25px] font-bold text-[#0F172A] leading-snug">
                    {group.title}
                  </h2>
                  <p className="text-[14.5px] text-[#475569] leading-relaxed">{group.desc}</p>
                </div>

                <ul className="lg:col-span-7 space-y-3.5 bg-white rounded-xl border border-[#E2E8F0] p-6">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-[14.5px] text-[#334155]">
                      <Check className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A]">{t.ctaTitle}</h2>
          <p className="text-[15px] text-[#475569] max-w-xl mx-auto">{t.ctaSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/#pricing"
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
