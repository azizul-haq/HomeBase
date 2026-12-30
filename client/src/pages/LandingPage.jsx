import React, { useState, useEffect, useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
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
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Receipt,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const HERO_SLIDES = [
  {
    id: 'bd-apartment',
    image:
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
    alt: 'Modern residential apartment building exterior',
    captionEn: 'Built for Bangladesh residential apartments',
    captionBn: 'বাংলাদেশের আধুনিক আবাসিক ভবনের জন্য তৈরি',
  },
  {
    id: 'excel-automation',
    image:
      'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80',
    alt: 'Digital billing workspace replacing spreadsheets',
    captionEn: 'Replace manual Excel sheets with 1-click billing',
    captionBn: 'ম্যানুয়াল এক্সেল বাদ দিয়ে ১-ক্লিকে মাসিক বিল',
  },
  {
    id: 'resident-living',
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Bright modern apartment living room',
    captionEn: 'Clear rent, utility & receipt portal for every flat',
    captionBn: 'প্রতিটি ফ্ল্যাটের ভাড়াটিয়ার জন্য পরিষ্কার পোর্টাল',
  },
  {
    id: 'organized-ops',
    image:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Organized property and finance operations desk',
    captionEn: 'Track dues, repairs, expenses & staff in one place',
    captionBn: 'বকেয়া, মেরামত, খরচ ও স্টাফ—সব এক জায়গায়',
  },
];

const OWNER_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';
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
    values: [
      {
        title: 'Monthly Rent & Meter Bills',
        desc: 'Auto-calculate flat rent, gas, water, and electricity meters every month.',
      },
      {
        title: 'Resident Self-Service',
        desc: 'Tenants check dues, view meter units, report repairs, and download PDF receipts.',
      },
      {
        title: 'Clear Staff Accountability',
        desc: 'Delegate daily tasks to managers and technicians while keeping full control.',
      },
    ],
    seeAllFeatures: 'See all features',
    howItWorksTitle: 'How it works',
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
    heroTitle: 'কাগজের খাতা ছাড়াই বাড়িভাড়া ও হিসাব সামলান।',
    heroSub:
      'ফ্ল্যাট ভাড়া, গ্যাস-পানি-বিদ্যুৎ বিল, ভাড়াটিয়ার তথ্য এবং মেরামতের কাজ এক জায়গায় গুছিয়ে রাখুন।',
    heroPrimary: 'সেটআপ অনুরোধ',
    heroSecondary: 'সুবিধাসমূহ দেখুন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    heroTrust: 'বাংলাদেশের আবাসিক ভবন মালিকদের জন্য তৈরি',
    values: [
      {
        title: 'মাসিক ভাড়া ও মিটার বিল',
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
    seeAllFeatures: 'সব সুবিধাসমূহ দেখুন',
    howItWorksTitle: 'কীভাবে কাজ করে',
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

const VALUE_ICONS = [Receipt, Smartphone, ShieldCheck];

export default function LandingPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const { user, isAuthenticated } = useAuth();

  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [failedImages, setFailedImages] = useState({});
  const touchStartX = useRef(null);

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
        // Keep static fallback if API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (sliderPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [sliderPaused]);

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
    <>
      {/* Section 1: Split Hero with Smooth 4-Slide Image Slider */}
      <section className="bg-white py-14 lg:py-24">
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
                to={isAuthenticated ? workspaceRoute : '/features'}
                className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14.5px] font-semibold transition-colors"
              >
                {isAuthenticated ? t.openWorkspace : t.heroSecondary}
              </Link>
            </div>
            <p className="text-[13px] text-[#475569] pt-1">{t.heroTrust}</p>
          </div>

          <div className="lg:col-span-6">
            <div
              className="group relative rounded-2xl overflow-hidden bg-[#122D2D] border border-[#E2E8F0] aspect-[4/3] sm:aspect-[16/11] select-none"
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

              {/* Prev / Next Chevrons on Hover */}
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

              {/* Slim Bottom Progress Dots */}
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

      {/* Section 2: Simple 3-Column Everyday Value Strip */}
      <section className="bg-white border-t border-[#E2E8F0] py-14 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {t.values.map((val, idx) => {
              const Icon = VALUE_ICONS[idx] || Receipt;
              return (
                <div key={val.title} className="space-y-2.5">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#147A6E]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-[17px] font-semibold text-[#0F172A]">{val.title}</h2>
                  <p className="text-[14.5px] text-[#475569] leading-relaxed">{val.desc}</p>
                </div>
              );
            })}
          </div>
          <div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#147A6E] hover:text-[#0F5E55] transition-colors"
            >
              {t.seeAllFeatures}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3: Simple 3-Step "How It Works" Strip */}
      <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-14 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A] tracking-tight">
              {t.howItWorksTitle}
            </h2>
            <p className="text-[15px] text-[#475569]">{t.howItWorksSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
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

      {/* Section 4: 2 Clean Alternating Photo Rows */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20 lg:space-y-24">
          {/* Row 1: For Building Owners */}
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
                    alt="Residential apartment exterior"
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
        </div>
      </section>

      {/* Section 5: Clean Live Pricing */}
      <section
        id="pricing"
        className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16 lg:py-24 scroll-mt-16"
      >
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

      {/* Section 6: Compact Live Demo Strip */}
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
    </>
  );
}
