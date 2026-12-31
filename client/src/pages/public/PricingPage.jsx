import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { formatMoney } from '@/lib/utils';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building, Building2, Check, Home } from 'lucide-react';

const PLAN_ICONS = {
  starter: { name: 'home', fallback: Home },
  growth: { name: 'apartment', fallback: Building2 },
  enterprise: { name: 'city-buildings', fallback: Building },
};

const PRICING_COPY = {
  en: {
    bannerPill: 'PRICING',
    title: 'Simple, transparent pricing',
    sub: 'One-time setup with half-yearly or yearly maintenance. Renew easily via bKash, Nagad, or bank transfer.',
    halfYearlyLabel: 'Half-Yearly (6 Months)',
    yearlyLabel: 'Yearly (12 Months · Save up to 10%)',
    popularBadge: 'Most Popular',
    setupLabel: 'One-time setup',
    maintLabel: 'Maintenance',
    customLabel: 'Custom',
    perHalfYear: '/6 mo',
    perYear: '/yr',
    requestSetupBtn: 'Request Setup',
    tiers: [
      {
        id: 'starter',
        name: 'Starter',
        units: 'Up to 20 units',
        setupAmount: 12000,
        halfYearlyAmount: 5500,
        yearlyAmount: 10000,
        desc: 'For single-building owners moving off paper registers.',
        featured: false,
        items: [
          'Up to 2 buildings and 20 flats',
          'Monthly rent and metered utility bills',
          'Resident portal with NID check and join code',
          'Official PDF invoices and money receipts',
        ],
      },
      {
        id: 'growth',
        name: 'Growth',
        units: 'Up to 50 units',
        setupAmount: 18000,
        halfYearlyAmount: 10000,
        yearlyAmount: 18000,
        desc: 'For multi-building owners working with a manager and staff.',
        featured: true,
        items: [
          'Up to 10 buildings and 50 flats',
          'Separate manager and maintenance staff logins',
          'Technician directory and repair expense tracking',
          'Staff deletion alerts and lease expiry reminders',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        units: '100+ units',
        setupAmount: null,
        halfYearlyAmount: null,
        yearlyAmount: null,
        desc: 'For large residential portfolios with custom capacity.',
        featured: false,
        items: [
          'Unlimited buildings and high unit capacity',
          'Full team permissions across multiple properties',
          'Complete PDF statements and audit history',
          'Dedicated Dhaka onboarding and support',
        ],
      },
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'What does the one-time setup fee cover?',
        a: 'It covers creating your isolated workspace, configuring your initial buildings, flats, and utility types, and onboarding your team.',
      },
      {
        q: 'What is the difference between Half-Yearly and Yearly maintenance?',
        a: 'Both plans include full hosting, updates, and support. Choosing Yearly saves you money compared to paying every 6 months.',
      },
      {
        q: 'How do we renew our maintenance subscription?',
        a: 'You can pay via bKash, Nagad, Bank Transfer, or Cash and submit your Transaction ID directly from your Owner License settings.',
      },
      {
        q: 'Can we upgrade our flat limit later?',
        a: 'Yes. Whenever you add more buildings or flats, you can request a plan upgrade and keep all your existing records intact.',
      },
    ],
    modal: {
      titlePrefix: 'Request Setup',
      desc: 'Share your name and phone number. We will contact you to set up your building.',
      recordedTitle: 'Request received',
      recordedPrefix: 'Thank you,',
      recordedMid: '. Your inquiry for',
      recordedSuffix: 'has been saved.',
      contactLine: 'onboarding@homebase.com.bd',
      openDemo: 'Open Demo',
      close: 'Close',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Azizul Haq',
      phoneLabel: 'Phone Number',
      phonePlaceholder: 'e.g. 01711-000000',
      unitsLabel: 'Buildings & Flats (optional)',
      unitsPlaceholder: 'e.g. 1 building, 18 flats in Mirpur',
      cancel: 'Cancel',
      submit: 'Send Request',
      copySummary: 'Copy Summary',
      emailDraft: 'Open Email',
    },
  },
  bn: {
    bannerPill: 'প্যাকেজ ও মূল্য',
    title: 'সহজ ও স্বচ্ছ মূল্য তালিকা',
    sub: 'এককালীন সেটআপ এবং ষাণ্মাসিক বা বাৎসরিক রক্ষণাবেক্ষণ। বিকাশ, নগদ বা ব্যাংকে সহজেই রিনিউ করুন।',
    halfYearlyLabel: 'ষাণ্মাসিক (৬ মাস)',
    yearlyLabel: 'বাৎসরিক (১২ মাস · সাশ্রয়)',
    popularBadge: 'জনপ্রিয়',
    setupLabel: 'এককালীন সেটআপ',
    maintLabel: 'রক্ষণাবেক্ষণ',
    customLabel: 'আলোচনা সাপেক্ষে',
    perHalfYear: '/৬ মাস',
    perYear: '/বছর',
    requestSetupBtn: 'সেটআপ অনুরোধ',
    tiers: [
      {
        id: 'starter',
        name: 'Starter',
        units: '২০ ইউনিট পর্যন্ত',
        setupAmount: 12000,
        halfYearlyAmount: 5500,
        yearlyAmount: 10000,
        desc: 'একক ভবনের মালিকদের জন্য সহজ ডিজিটাল হিসাব।',
        featured: false,
        items: [
          '২টি ভবন ও ২০টি ফ্ল্যাট পর্যন্ত',
          'মাসিক ভাড়া ও মিটারভিত্তিক ইউটিলিটি বিল',
          'NID যাচাই ও জয়েন কোডসহ ভাড়াটিয়া পোর্টাল',
          'অফিসিয়াল PDF ইনভয়েস ও মানি রসিদ',
        ],
      },
      {
        id: 'growth',
        name: 'Growth',
        units: '৫০ ইউনিট পর্যন্ত',
        setupAmount: 18000,
        halfYearlyAmount: 10000,
        yearlyAmount: 18000,
        desc: 'ম্যানেজার ও স্টাফসহ একাধিক ভবন পরিচালনার জন্য।',
        featured: true,
        items: [
          '১০টি ভবন ও ৫০টি ফ্ল্যাট পর্যন্ত',
          'ম্যানেজার ও মেইনটেন্যান্স স্টাফের আলাদা লগইন',
          'মিস্ত্রি ডিরেক্টরি ও মেরামত খরচের হিসাব',
          'স্টাফ ডিলিট সতর্কতা ও চুক্তি নবায়ন রিমাইন্ডার',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        units: '১০০+ ইউনিট',
        setupAmount: null,
        halfYearlyAmount: null,
        yearlyAmount: null,
        desc: 'বড় আবাসিক প্রপার্টির জন্য কাস্টম প্যাকেজ।',
        featured: false,
        items: [
          'আনলিমিটেড ভবন ও বড় সংখ্যক ফ্ল্যাট',
          'একাধিক প্রপার্টিতে পূর্ণাঙ্গ টিম পারমিশন',
          'সম্পূর্ণ PDF স্টেটমেন্ট ও অডিট ইতিহাস',
          'ঢাকায় ডেডিকেটেড অনবোর্ডিং ও সহায়তা',
        ],
      },
    ],
    faqTitle: 'সাধারণ জিজ্ঞাসা',
    faqs: [
      {
        q: 'এককালীন সেটআপ ফিতে কী কী অন্তর্ভুক্ত থাকে?',
        a: 'আপনার আলাদা ওয়ার্কস্পেস তৈরি, ভবন ও ফ্ল্যাটের প্রাথমিক তথ্য সেটআপ এবং আপনার টিমকে ব্যবহার শেখানো এর অন্তর্ভুক্ত।',
      },
      {
        q: 'ষাণ্মাসিক ও বাৎসরিক রক্ষণাবেক্ষণের পার্থক্য কী?',
        a: 'দুটিতেই সম্পূর্ণ হোস্টিং, আপডেট ও সাপোর্ট থাকে। বাৎসরিক প্যাকেজ নিলে ৬ মাস পরপর নেওয়ার তুলনায় খরচ কম হয়।',
      },
      {
        q: 'কীভাবে সাবস্ক্রিপশন রিনিউ করবো?',
        a: 'বিকাশ, নগদ, ব্যাংক ট্রান্সফার বা নগদে পেমেন্ট করে মালিকের লাইসেন্স সেটিংস থেকে Transaction ID জমা দিলেই হবে।',
      },
      {
        q: 'পরে ফ্ল্যাটের সংখ্যা বাড়ানো যাবে কি?',
        a: 'হ্যাঁ, নতুন ভবন বা ফ্ল্যাট যোগ করলে আপনার সব পুরনো হিসাব ঠিক রেখেই সহজে প্যাকেজ আপগ্রেড করা যাবে।',
      },
    ],
    modal: {
      titlePrefix: 'সেটআপ অনুরোধ',
      desc: 'আপনার নাম ও ফোন নম্বর দিন। আমাদের টিম আপনার ভবনের সেটআপের জন্য যোগাযোগ করবে।',
      recordedTitle: 'অনুরোধ গ্রহণ করা হয়েছে',
      recordedPrefix: 'ধন্যবাদ,',
      recordedMid: '। আপনার',
      recordedSuffix: 'প্যাকেজের অনুরোধ সংরক্ষিত হয়েছে।',
      contactLine: 'onboarding@homebase.com.bd',
      openDemo: 'ডেমো দেখুন',
      close: 'বন্ধ করুন',
      nameLabel: 'আপনার নাম',
      namePlaceholder: 'যেমন: আজিজুল হক',
      phoneLabel: 'ফোন নম্বর',
      phonePlaceholder: 'যেমন: 01711-000000',
      unitsLabel: 'ভবন ও ফ্ল্যাট সংখ্যা (ঐচ্ছিক)',
      unitsPlaceholder: 'যেমন: ১টি ভবন, ১৮টি ফ্ল্যাট, মিরপুর',
      cancel: 'বাতিল',
      submit: 'অনুরোধ পাঠান',
      copySummary: 'সারাংশ কপি করুন',
      emailDraft: 'ইমেইল খুলুন',
    },
  },
};

export default function PricingPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = PRICING_COPY[lang];

  const [billingCycle, setBillingCycle] = useState('yearly');
  const [livePlans, setLivePlans] = useState([]);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState('Growth');
  const [selectedSlug, setSelectedSlug] = useState('growth');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [inquiryReceipt, setInquiryReceipt] = useState(null);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', units: '' });

  useEffect(() => {
    let active = true;
    api
      .get('/public/plans')
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setLivePlans(res.data);
        }
      })
      .catch(() => {
        // Keep clean static fallback if API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedTiers =
    livePlans.length > 0
      ? livePlans.map((lp) => {
          const localMatch = t.tiers.find((lt) => lt.id === lp.slug);
          const rawItems =
            lang === 'bn' && localMatch
              ? localMatch.items
              : Array.isArray(lp.features) && lp.features.length > 0
              ? lp.features
              : localMatch?.items || [];
          return {
            id: lp.slug,
            name: lp.name || localMatch?.name || lp.slug,
            units:
              lp.badge_text ||
              localMatch?.units ||
              (lp.max_units ? `Up to ${lp.max_units} units` : '100+ units'),
            setupAmount: lp.is_custom ? null : Number(lp.setup_fee || 0),
            halfYearlyAmount: lp.is_custom ? null : Number(lp.half_yearly_fee || 0),
            yearlyAmount: lp.is_custom ? null : Number(lp.yearly_fee || 0),
            desc:
              lang === 'bn' && localMatch
                ? localMatch.desc
                : lp.tagline || localMatch?.desc || '',
            featured: Boolean(lp.is_popular),
            items: rawItems.slice(0, 5),
          };
        })
      : t.tiers;

  const openSetupModal = (tierName, tierSlug = 'growth') => {
    setSelectedTier(tierName);
    setSelectedSlug(tierSlug);
    setInquirySubmitted(false);
    setInquiryError('');
    setInquiryReceipt(null);
    setSetupModalOpen(true);
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setInquiryError('');
    setInquirySubmitting(true);
    try {
      const res = await api.post('/public/setup-inquiries', {
        full_name: inquiryForm.name.trim(),
        phone: inquiryForm.phone.trim(),
        estimated_units: inquiryForm.units.trim(),
        plan_slug: selectedSlug || 'growth',
        billing_cycle: billingCycle === 'half_yearly' ? 'HALF_YEARLY' : 'YEARLY',
      });
      setInquiryReceipt(res?.data || null);
      setInquirySubmitted(true);
    } catch (err) {
      setInquiryError(err.message || 'Could not submit inquiry right now. Please try again.');
    } finally {
      setInquirySubmitting(false);
    }
  };

  return (
    <div className="bg-[#F7FAF8]">
      {/* Executive Forest Banner + Billing Cycle Toggle */}
      <section className="bg-gradient-to-br from-[#0C2522] via-[#123B36] to-[#1B5149] text-white py-16 lg:py-20 border-b border-[#A9CDB8]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#A9CDB8]">
            {t.bannerPill}
          </p>
          <h1 className="text-[34px] sm:text-[44px] lg:text-[48px] font-extrabold font-display tracking-[-0.03em] leading-[1.1] max-w-2xl">
            {t.title}
          </h1>
          <p className="text-[16px] text-[#D8E7E1] max-w-xl leading-relaxed">{t.sub}</p>
          <div className="pt-2 inline-flex flex-wrap rounded-xl border border-[#A9CDB8]/25 bg-white/[0.08] p-1 backdrop-blur-sm gap-1">
            <button
              type="button"
              onClick={() => setBillingCycle('half_yearly')}
              className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                billingCycle === 'half_yearly'
                  ? 'bg-white text-[#123B36] shadow-sm'
                  : 'text-[#E4EEEA] hover:text-white'
              }`}
            >
              {t.halfYearlyLabel}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                billingCycle === 'yearly'
                  ? 'bg-white text-[#123B36] shadow-sm'
                  : 'text-[#E4EEEA] hover:text-white'
              }`}
            >
              {t.yearlyLabel}
            </button>
          </div>
        </div>
      </section>

      {/* 3-Column Plans Grid */}
      <section className="py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {displayedTiers.map((tier) => {
              const rate =
                tier.halfYearlyAmount === null
                  ? t.customLabel
                  : billingCycle === 'yearly'
                  ? formatMoney(tier.yearlyAmount)
                  : formatMoney(tier.halfYearlyAmount);
              const suffix =
                tier.halfYearlyAmount === null
                  ? ''
                  : billingCycle === 'yearly'
                  ? t.perYear
                  : t.perHalfYear;
              const planIcon = PLAN_ICONS[tier.id] || PLAN_ICONS.growth;

              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 ${
                    tier.featured
                      ? 'bg-gradient-to-br from-[#123B36] via-[#174842] to-[#1E5950] text-white border border-[#A9CDB8]/30 relative shadow-[0_22px_50px_-15px_rgba(18,59,54,0.38)] lg:-translate-y-1.5'
                      : 'bg-white text-[#0C2522] border border-[#D8E5DF] shadow-card hover:border-[#A9CDB8] hover:shadow-card-hover'
                  }`}
                >
                  {tier.featured && (
                    <span className="absolute -top-3.5 right-6 rounded-full bg-[#A9CDB8] text-[#0C2522] text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 shadow-sm">
                      {t.popularBadge}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                            tier.featured
                              ? 'bg-white/10 border border-[#A9CDB8]/30'
                              : 'bg-[#E4EEEA] border border-[#C8DDD3]'
                          }`}
                        >
                          <Icons8Icon
                            name={planIcon.name}
                            size={24}
                            fallback={planIcon.fallback}
                            fallbackClassName={`h-5 w-5 ${
                              tier.featured ? 'text-[#A9CDB8]' : 'text-[#123B36]'
                            }`}
                          />
                        </div>
                        <h2
                          className={`text-[21px] font-bold font-display ${
                            tier.featured ? 'text-white' : 'text-[#123B36]'
                          }`}
                        >
                          {tier.name}
                        </h2>
                      </div>
                      <span
                        className={`text-[12px] font-semibold rounded-full px-2.5 py-0.5 shrink-0 ${
                          tier.featured
                            ? 'bg-white/10 text-[#A9CDB8] border border-white/15'
                            : 'bg-[#E4EEEA] text-[#123B36] border border-[#C8DDD3]'
                        }`}
                      >
                        {tier.units}
                      </span>
                    </div>
                    <p
                      className={`mt-3 text-[14px] leading-relaxed ${
                        tier.featured ? 'text-[#D8E7E1]' : 'text-[#425B57]'
                      }`}
                    >
                      {tier.desc}
                    </p>

                    <div
                      className={`my-6 p-4 rounded-xl border space-y-2.5 ${
                        tier.featured
                          ? 'bg-white/[0.06] border-white/15'
                          : 'bg-[#F7FAF8] border-[#D8E5DF]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-[13px] ${
                            tier.featured ? 'text-[#C8DFD6]' : 'text-[#425B57]'
                          }`}
                        >
                          {t.setupLabel}
                        </span>
                        <span
                          className={`text-[18px] font-bold font-display tabular-nums ${
                            tier.featured ? 'text-white' : 'text-[#123B36]'
                          }`}
                        >
                          {tier.setupAmount === null ? t.customLabel : formatMoney(tier.setupAmount)}
                        </span>
                      </div>
                      <div
                        className={`flex items-baseline justify-between gap-2 pt-2.5 border-t ${
                          tier.featured ? 'border-white/15' : 'border-[#D8E5DF]'
                        }`}
                      >
                        <span
                          className={`text-[13px] ${
                            tier.featured ? 'text-[#C8DFD6]' : 'text-[#425B57]'
                          }`}
                        >
                          {t.maintLabel}
                        </span>
                        <div className="text-right">
                          <span
                            className={`text-[22px] font-bold font-display tabular-nums ${
                              tier.featured ? 'text-[#A9CDB8]' : 'text-[#3E8E7E]'
                            }`}
                          >
                            {rate}
                          </span>
                          {suffix && (
                            <span
                              className={`text-[12.5px] ml-1 ${
                                tier.featured ? 'text-[#C8DFD6]' : 'text-[#5F7B75]'
                              }`}
                            >
                              {suffix}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <ul
                      className={`space-y-3 text-[14px] ${
                        tier.featured ? 'text-[#E4EEEA]' : 'text-[#2F4844]'
                      }`}
                    >
                      {tier.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span
                            className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              tier.featured
                                ? 'bg-[#3E8E7E]/35 border border-[#A9CDB8]/40 text-[#A9CDB8]'
                                : 'bg-[#E4EEEA] border border-[#A9CDB8] text-[#123B36]'
                            }`}
                          >
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupModal(tier.name, tier.id)}
                    className={`mt-7 w-full h-12 rounded-xl text-[14px] font-bold transition-all active:scale-[0.99] ${
                      tier.featured
                        ? 'bg-[#A9CDB8] hover:bg-[#BEDBC9] text-[#0C2522] shadow-md'
                        : 'bg-[#123B36] hover:bg-[#194E47] text-white shadow-sm'
                    }`}
                  >
                    {t.requestSetupBtn}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compact Pricing FAQ */}
      <section className="bg-white border-t border-[#D8E5DF] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-9">
          <h2 className="text-[26px] font-bold font-display text-[#123B36] tracking-[-0.02em] text-center">
            {t.faqTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {t.faqs.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-[#D8E5DF] bg-[#F7FAF8] p-6 space-y-2"
              >
                <h3 className="text-[15.5px] font-bold font-display text-[#123B36]">{item.q}</h3>
                <p className="text-[14px] text-[#425B57] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Request Setup Modal (Wired to POST /api/v1/public/setup-inquiries) */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#123B36]">
              {t.modal.titlePrefix} · {selectedTier}
            </DialogTitle>
            <DialogDescription className="text-[#425B57]">{t.modal.desc}</DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-[#A9CDB8] bg-[#F7FAF8] p-4 space-y-2 text-[13.5px] text-[#0C2522]">
                <div className="flex items-center gap-2 font-semibold text-[#123B36]">
                  <Check className="h-4 w-4 text-[#3E8E7E]" /> {t.modal.recordedTitle}
                </div>
                <p className="text-[#2F4844]">
                  {t.modal.recordedPrefix} {inquiryForm.name}
                  {t.modal.recordedMid} <strong>{selectedTier}</strong> {t.modal.recordedSuffix}
                </p>
                <div className="rounded-lg bg-white border border-[#D8E5DF] p-2.5 text-[12.5px] text-[#2F4844] space-y-0.5">
                  {inquiryReceipt?.inquiry_code && (
                    <div>
                      <strong>Ref:</strong>{' '}
                      <span className="font-mono text-[#3E8E7E]">
                        {inquiryReceipt.inquiry_code}
                      </span>
                    </div>
                  )}
                  <div>
                    <strong>Plan:</strong> {selectedTier}
                  </div>
                  <div>
                    <strong>Phone:</strong> {inquiryForm.phone}
                  </div>
                </div>
                <p className="font-mono text-[12px] text-[#425B57]">{t.modal.contactLine}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const text = `HomeBase Setup Request\nPlan: ${selectedTier}\nName: ${inquiryForm.name}\nPhone: ${inquiryForm.phone}\nPortfolio: ${inquiryForm.units || 'Not specified'}`;
                    try {
                      await navigator.clipboard.writeText(text);
                    } catch (_) {
                      // ignore clipboard restrictions
                    }
                  }}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-[#D8E5DF] bg-white text-[12.5px] font-semibold text-[#123B36] hover:bg-[#F7FAF8]"
                >
                  {t.modal.copySummary}
                </button>
                <a
                  href={`mailto:onboarding@homebase.com.bd?subject=${encodeURIComponent(
                    `HomeBase ${selectedTier} Setup Inquiry`
                  )}&body=${encodeURIComponent(
                    `Hello HomeBase Team,\n\nPlan: ${selectedTier}\nName: ${inquiryForm.name}\nPhone: ${inquiryForm.phone}\nPortfolio: ${inquiryForm.units || 'Not specified'}\n`
                  )}`}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold"
                >
                  {t.modal.emailDraft}
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#3E8E7E] hover:bg-[#317668] text-white text-[12.5px] font-semibold"
                >
                  {t.modal.openDemo}
                </Link>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#D8E5DF] text-sm font-semibold text-[#123B36] hover:bg-[#F7FAF8]"
                >
                  {t.modal.close}
                </button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-3.5">
              {inquiryError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] font-medium text-rose-700">
                  {inquiryError}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="p_inq_name" className="text-[#2F4844] font-semibold">
                  {t.modal.nameLabel}
                </Label>
                <Input
                  id="p_inq_name"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                  placeholder={t.modal.namePlaceholder}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p_inq_phone" className="text-[#2F4844] font-semibold">
                  {t.modal.phoneLabel}
                </Label>
                <Input
                  id="p_inq_phone"
                  required
                  value={inquiryForm.phone}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                  placeholder={t.modal.phonePlaceholder}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p_inq_units" className="text-[#2F4844] font-semibold">
                  {t.modal.unitsLabel}
                </Label>
                <Input
                  id="p_inq_units"
                  value={inquiryForm.units}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, units: e.target.value })}
                  placeholder={t.modal.unitsPlaceholder}
                />
              </div>
              <DialogFooter className="gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#D8E5DF] text-sm font-semibold text-[#123B36] hover:bg-[#F7FAF8]"
                >
                  {t.modal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={inquirySubmitting}
                  className="h-9 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {inquirySubmitting ? 'Submitting...' : t.modal.submit}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
