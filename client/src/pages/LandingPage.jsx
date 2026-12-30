import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { formatMoney, getDefaultRouteForUser } from '@/lib/utils';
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
import {
  ArrowRight,
  Check,
  KeyRound,
  Menu,
  Receipt,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80';
const OWNER_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';
const RESIDENT_IMAGE =
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80';

const COPY = {
  en: {
    nav: [
      { id: 'features', label: 'Features' },
      { id: 'pricing', label: 'Pricing' },
      { id: 'live-demo', label: 'Live Demo' },
    ],
    signIn: 'Sign In',
    residentJoin: 'Resident Join',
    openWorkspace: 'Open Workspace',
    heroTitle: 'Manage your buildings and rent without paper.',
    heroSub:
      'Keep flat rent, gas and electricity bills, tenant records, and repair requests organized in one calm place.',
    heroPrimary: 'Request Setup',
    heroSecondary: 'Sign In',
    heroTrust: 'Built for Dhaka & Bangladesh apartment owners',
    heroCaption: 'Subash Villa · 18/20 Flats Occupied',
    values: [
      {
        title: 'Rent & Utility Bills',
        desc: 'Auto-calculate flat rent, gas, water, and electricity meters every month.',
      },
      {
        title: 'Resident Self-Service',
        desc: 'Tenants check dues, view meter units, report repairs, and download PDF receipts.',
      },
      {
        title: 'Staff Accountability',
        desc: 'Delegate daily tasks to managers and technicians while keeping full control.',
      },
    ],
    ownerRow: {
      heading: 'For Building Owners',
      title: 'Everything about your flats, rent, and expenses at a glance.',
      bullets: [
        'Send clear monthly bills and official PDF receipts in seconds',
        'Track repair tickets, technician contacts, and building expenses',
        'See occupied vs. vacant flats and pending dues across every building',
      ],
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
    pricingTitle: 'Simple, transparent pricing',
    pricingSub:
      'One-time setup with half-yearly or yearly maintenance. Renew via bKash, Nagad, or bank transfer.',
    halfYearlyLabel: 'Half-Yearly (6 Months)',
    yearlyLabel: 'Yearly (12 Months)',
    popularBadge: 'Popular',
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
          'Tenant portal with NID check and join code',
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
    footer: {
      tagline: 'Calm residential building management for apartment owners in Bangladesh.',
      productHeading: 'Product',
      accessHeading: 'Access',
      links: [
        { label: 'Features', id: 'features' },
        { label: 'Pricing', id: 'pricing' },
        { label: 'Live Demo', id: 'live-demo' },
      ],
      signIn: 'Sign In',
      residentJoin: 'Resident Join',
      superAdmin: 'Platform Admin',
      copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
    },
    modal: {
      titlePrefix: 'Request Setup',
      desc: 'Share your name and phone number. We will contact you to set up your building.',
      recordedTitle: 'Request received',
      recordedPrefix: 'Thank you,',
      recordedMid: '. Your inquiry for',
      recordedSuffix: 'has been saved.',
      contactLine: 'onboarding@homebase.com.bd · +880 1700-000000',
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
    nav: [
      { id: 'features', label: 'সুবিধাসমূহ' },
      { id: 'pricing', label: 'প্যাকেজ' },
      { id: 'live-demo', label: 'লাইভ ডেমো' },
    ],
    signIn: 'লগইন',
    residentJoin: 'ভাড়াটিয়া যোগ',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    heroTitle: 'কাগজের খাতা ছাড়াই বাড়িভাড়া ও হিসাব সামলান।',
    heroSub:
      'ফ্ল্যাট ভাড়া, গ্যাস-পানি-বিদ্যুৎ বিল, ভাড়াটিয়ার তথ্য এবং মেরামতের কাজ এক জায়গায় গুছিয়ে রাখুন।',
    heroPrimary: 'সেটআপ অনুরোধ',
    heroSecondary: 'লগইন',
    heroTrust: 'ঢাকা ও বাংলাদেশের আবাসিক ভবন মালিকদের জন্য তৈরি',
    heroCaption: 'সুবাস ভিলা · ১৮/২০টি ফ্ল্যাট ভাড়া',
    values: [
      {
        title: 'ভাড়া ও ইউটিলিটি বিল',
        desc: 'প্রতি মাসে ফ্ল্যাট ভাড়া, গ্যাস, পানি ও বিদ্যুৎ মিটারের বিল সহজেই তৈরি করুন।',
      },
      {
        title: 'ভাড়াটিয়া পোর্টাল',
        desc: 'ভাড়াটিয়ারা নিজেরাই বকেয়া, মিটার রিডিং, মেরামতের আপডেট ও PDF রসিদ দেখতে পারবেন।',
      },
      {
        title: 'স্টাফ পরিচালনা',
        desc: 'ম্যানেজার ও মিস্ত্রিকে কাজের দায়িত্ব দিন এবং সব হিসাবের ওপর পূর্ণ নিয়ন্ত্রণ রাখুন।',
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
    pricingTitle: 'সহজ ও স্বচ্ছ প্যাকেজ',
    pricingSub:
      'এককালীন সেটআপ ও ষাণ্মাসিক বা বাৎসরিক রক্ষণাবেক্ষণ। বিকাশ, নগদ বা ব্যাংকে রিনিউ করুন।',
    halfYearlyLabel: 'ষাণ্মাসিক (৬ মাস)',
    yearlyLabel: 'বাৎসরিক (১২ মাস)',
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
    footer: {
      tagline: 'বাংলাদেশের আবাসিক ভবন মালিকদের জন্য সহজ ও নির্ভরযোগ্য পরিচালনা ব্যবস্থা।',
      productHeading: 'প্ল্যাটফর্ম',
      accessHeading: 'অ্যাক্সেস',
      links: [
        { label: 'সুবিধাসমূহ', id: 'features' },
        { label: 'প্যাকেজ', id: 'pricing' },
        { label: 'লাইভ ডেমো', id: 'live-demo' },
      ],
      signIn: 'লগইন',
      residentJoin: 'ভাড়াটিয়া যোগ',
      superAdmin: 'সুপার অ্যাডমিন',
      copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
    },
    modal: {
      titlePrefix: 'সেটআপ অনুরোধ',
      desc: 'আপনার নাম ও ফোন নম্বর দিন। আমাদের টিম আপনার ভবনের সেটআপের জন্য যোগাযোগ করবে।',
      recordedTitle: 'অনুরোধ গ্রহণ করা হয়েছে',
      recordedPrefix: 'ধন্যবাদ,',
      recordedMid: '। আপনার',
      recordedSuffix: 'প্যাকেজের অনুরোধ সংরক্ষিত হয়েছে।',
      contactLine: 'onboarding@homebase.com.bd · +880 1700-000000',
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

const VALUE_ICONS = [Receipt, Smartphone, ShieldCheck];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [lang, setLang] = useState('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState('yearly');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState('Growth');
  const [selectedSlug, setSelectedSlug] = useState('growth');
  const [livePlans, setLivePlans] = useState([]);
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

  const t = COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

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
            items: rawItems.slice(0, 4),
          };
        })
      : t.tiers;

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A] overflow-x-clip">
      {/* 1. Clean Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon size={30} />
            <span className="text-[17px] font-bold tracking-tight text-[#0F172A]">HomeBase</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#334155]">
            {t.nav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="hover:text-[#147A6E] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  lang === 'en'
                    ? 'bg-[#122D2D] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  lang === 'bn'
                    ? 'bg-[#122D2D] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                বাং
              </button>
            </div>

            {isAuthenticated ? (
              <Link
                to={workspaceRoute}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13.5px] font-semibold transition-colors"
              >
                {t.openWorkspace}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-xl border border-[#CBD5E1] text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  {t.residentJoin}
                </Link>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13.5px] font-semibold transition-colors"
                >
                  {t.signIn}
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-1">
              {t.nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="text-left px-2 py-2 rounded-lg text-[14px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] flex gap-2">
              {isAuthenticated ? (
                <Link
                  to={workspaceRoute}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#147A6E] text-white text-[13.5px] font-semibold"
                >
                  {t.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="flex-1 inline-flex items-center justify-center h-10 rounded-xl border border-[#CBD5E1] text-[13.5px] font-semibold text-[#0F172A]"
                  >
                    {t.residentJoin}
                  </Link>
                  <Link
                    to="/login"
                    className="flex-1 inline-flex items-center justify-center h-10 rounded-xl bg-[#147A6E] text-white text-[13.5px] font-semibold"
                  >
                    {t.signIn}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Spacious Split Hero */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-[34px] sm:text-[42px] lg:text-[46px] font-bold tracking-tight text-[#0F172A] leading-[1.15]">
              {t.heroTitle}
            </h1>
            <p className="text-[16px] sm:text-[17px] text-[#475569] leading-relaxed max-w-lg">
              {t.heroSub}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openSetupModal('Growth', 'growth')}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14.5px] font-semibold transition-colors"
              >
                {t.heroPrimary}
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to={isAuthenticated ? workspaceRoute : '/login'}
                className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14.5px] font-semibold transition-colors"
              >
                {isAuthenticated ? t.openWorkspace : t.heroSecondary}
              </Link>
            </div>
            <p className="text-[13px] text-[#475569] pt-1">{t.heroTrust}</p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden bg-[#E2E8F0] border border-[#E2E8F0] aspect-[4/3]">
              <img
                src={HERO_IMAGE}
                alt="Modern residential apartment building"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 rounded-xl bg-white/95 backdrop-blur px-3.5 py-2 border border-[#E2E8F0] shadow-sm">
                <span className="text-[12.5px] font-semibold text-[#0F172A]">
                  {t.heroCaption}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Simple 3-Column Everyday Value Strip */}
      <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-14 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {t.values.map((val, idx) => {
            const Icon = VALUE_ICONS[idx] || Receipt;
            return (
              <div key={val.title} className="space-y-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#E2E8F0] text-[#147A6E]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#0F172A]">{val.title}</h2>
                <p className="text-[14.5px] text-[#475569] leading-relaxed">{val.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 2 Alternating Real-Photo Feature Rows */}
      <section id="features" className="bg-white py-16 lg:py-24 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20 lg:space-y-24">
          {/* Row 1: For Building Owners */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden bg-[#E2E8F0] border border-[#E2E8F0] aspect-[4/3]">
                <img
                  src={OWNER_IMAGE}
                  alt="Residential apartment exterior"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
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
            </div>
          </div>

          {/* Row 2: For Residents */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 lg:order-2">
              <div className="rounded-2xl overflow-hidden bg-[#E2E8F0] border border-[#E2E8F0] aspect-[4/3]">
                <img
                  src={RESIDENT_IMAGE}
                  alt="Bright modern apartment living room"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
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
        </div>
      </section>

      {/* 5. Clean Live Pricing Section */}
      <section id="pricing" className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16 lg:py-24 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0F172A] tracking-tight">
              {t.pricingTitle}
            </h2>
            <p className="text-[15px] text-[#475569]">{t.pricingSub}</p>
            <div className="pt-3 inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
              <button
                type="button"
                onClick={() => setBillingCycle('half_yearly')}
                className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                  billingCycle === 'half_yearly'
                    ? 'bg-[#122D2D] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {t.halfYearlyLabel}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-[#147A6E] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {t.yearlyLabel}
              </button>
            </div>
          </div>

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

              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl bg-white p-6 flex flex-col justify-between ${
                    tier.featured
                      ? 'border-2 border-[#147A6E] relative'
                      : 'border border-[#E2E8F0]'
                  }`}
                >
                  {tier.featured && (
                    <span className="absolute -top-3 right-6 rounded-full bg-[#147A6E] text-white text-[11px] font-semibold px-3 py-0.5">
                      {t.popularBadge}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[19px] font-bold text-[#0F172A]">{tier.name}</h3>
                      <span className="text-[12px] font-medium text-[#147A6E]">{tier.units}</span>
                    </div>
                    <p className="mt-2 text-[14px] text-[#475569] leading-relaxed">{tier.desc}</p>

                    <div className="my-5 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13px] text-[#475569]">{t.setupLabel}</span>
                        <span className="text-[18px] font-bold text-[#0F172A] tabular-nums">
                          {tier.setupAmount === null ? t.customLabel : formatMoney(tier.setupAmount)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                        <span className="text-[13px] text-[#475569]">{t.maintLabel}</span>
                        <div className="text-right">
                          <span className="text-[20px] font-bold text-[#147A6E] tabular-nums">
                            {rate}
                          </span>
                          {suffix && (
                            <span className="text-[12.5px] text-[#475569] ml-1">{suffix}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-[13.5px] text-[#334155]">
                      {tier.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupModal(tier.name, tier.id)}
                    className={`mt-6 w-full h-11 rounded-xl text-[14px] font-semibold transition-colors ${
                      tier.featured
                        ? 'bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                        : 'bg-[#122D2D] hover:bg-[#1a3f3f] text-white'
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

      {/* 6. Quiet Live Demo Strip */}
      <section id="live-demo" className="bg-white border-t border-[#E2E8F0] py-16 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-[22px] font-bold text-[#0F172A]">{t.demo.title}</h2>
              <p className="text-[14.5px] text-[#475569]">{t.demo.sub}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[13px]">
                {t.demo.roles.map((r) => (
                  <div
                    key={r.email}
                    className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 flex items-center justify-between gap-2"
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

      {/* Minimal 3-Column Footer */}
      <footer className="bg-[#122D2D] text-white py-12 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon size={28} />
              <span className="text-[16px] font-bold">HomeBase</span>
            </div>
            <p className="text-[13.5px] text-[#D1E5E4] leading-relaxed max-w-xs">
              {t.footer.tagline}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-[13px] font-semibold text-white">{t.footer.productHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
              {t.footer.links.map((lnk) => (
                <li key={lnk.id}>
                  <button
                    type="button"
                    onClick={() => scrollTo(lnk.id)}
                    className="hover:text-white transition-colors"
                  >
                    {lnk.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-[13px] font-semibold text-white">{t.footer.accessHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  {t.footer.signIn}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  {t.footer.residentJoin}
                </Link>
              </li>
              <li>
                <Link to="/super-admin/login" className="hover:text-white transition-colors">
                  {t.footer.superAdmin}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-white/15 text-[12.5px] text-[#D1E5E4]">
          {t.footer.copyright}
        </div>
      </footer>

      {/* Request Setup Modal (Wired to POST /api/v1/public/setup-inquiries) */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#0F172A]">
              {t.modal.titlePrefix} · {selectedTier}
            </DialogTitle>
            <DialogDescription className="text-[#475569]">{t.modal.desc}</DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-[#147A6E]/30 bg-[#F8FAFC] p-4 space-y-2 text-[13.5px] text-[#0F172A]">
                <div className="flex items-center gap-2 font-semibold text-[#147A6E]">
                  <Check className="h-4 w-4" /> {t.modal.recordedTitle}
                </div>
                <p className="text-[#334155]">
                  {t.modal.recordedPrefix} {inquiryForm.name}
                  {t.modal.recordedMid} <strong>{selectedTier}</strong> {t.modal.recordedSuffix}
                </p>
                <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-[12.5px] text-[#334155] space-y-0.5">
                  {inquiryReceipt?.inquiry_code && (
                    <div>
                      <strong>Ref:</strong>{' '}
                      <span className="font-mono text-[#147A6E]">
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
                <p className="font-mono text-[12px] text-[#334155]">{t.modal.contactLine}</p>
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
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[12.5px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  {t.modal.copySummary}
                </button>
                <a
                  href={`mailto:onboarding@homebase.com.bd?subject=${encodeURIComponent(
                    `HomeBase ${selectedTier} Setup Inquiry`
                  )}&body=${encodeURIComponent(
                    `Hello HomeBase Team,\n\nPlan: ${selectedTier}\nName: ${inquiryForm.name}\nPhone: ${inquiryForm.phone}\nPortfolio: ${inquiryForm.units || 'Not specified'}\n`
                  )}`}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#122D2D] hover:bg-[#1a3f3f] text-white text-[12.5px] font-semibold"
                >
                  {t.modal.emailDraft}
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12.5px] font-semibold"
                >
                  {t.modal.openDemo}
                </Link>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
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
                <Label htmlFor="inq_name" className="text-[#334155] font-semibold">
                  {t.modal.nameLabel}
                </Label>
                <Input
                  id="inq_name"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                  placeholder={t.modal.namePlaceholder}
                  className="placeholder:text-slate-500 text-[#0F172A]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_phone" className="text-[#334155] font-semibold">
                  {t.modal.phoneLabel}
                </Label>
                <Input
                  id="inq_phone"
                  required
                  value={inquiryForm.phone}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                  placeholder={t.modal.phonePlaceholder}
                  className="placeholder:text-slate-500 text-[#0F172A]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_units" className="text-[#334155] font-semibold">
                  {t.modal.unitsLabel}
                </Label>
                <Input
                  id="inq_units"
                  value={inquiryForm.units}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, units: e.target.value })}
                  placeholder={t.modal.unitsPlaceholder}
                  className="placeholder:text-slate-500 text-[#0F172A]"
                />
              </div>
              <DialogFooter className="gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  {t.modal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={inquirySubmitting}
                  className="h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-semibold disabled:opacity-60"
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
