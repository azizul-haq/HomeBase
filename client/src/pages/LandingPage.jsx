import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';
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
  Building2,
  Wrench,
  Home,
  Receipt,
  ShieldCheck,
  FileText,
  Smartphone,
  ArrowRight,
  ChevronRight,
  Menu,
  X,
  Check,
  CheckCircle2,
  KeyRound,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1800&q=80';
const INTERIOR_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

const PORTAL_CARDS = [
  {
    icon: Building2,
    squircleClass: 'bg-[#E6F4F2] text-[#147A6E]',
    title: 'Owner & Admin Portal',
    description:
      'Manage buildings, rent roll, NID KYC approvals, staff RBAC permissions, and BI analytics.',
    ctaLabel: 'Access Portal',
    to: '/login',
  },
  {
    icon: Wrench,
    squircleClass: 'bg-[#ECFDF5] text-[#059669]',
    title: 'Manager & Maintenance',
    description:
      'Record meter readings, run monthly billing, dispatch repair tickets, and track expenses.',
    ctaLabel: 'Access Portal',
    to: '/login',
  },
  {
    icon: Home,
    squircleClass: 'bg-[#FFFBEB] text-[#D97706]',
    title: 'Resident / Tenant Portal',
    description:
      'View active lease (AGR-), pay via bKash or Nagad, download receipts, and log repairs.',
    ctaLabel: 'Join with HB-AZIZUL',
    to: '/register?join=HB-AZIZUL',
  },
];

const HIGHLIGHTS = [
  {
    icon: Receipt,
    iconBg: 'bg-[#E6F4F2] text-[#147A6E]',
    tag: 'BILLING',
    tagBg: 'bg-[#E6F4F2] text-[#0F766E]',
    meta: 'Pro-Rata & FIFO',
    title: 'Automated Rent & Metered Utility Invoices',
  },
  {
    icon: ShieldCheck,
    iconBg: 'bg-[#ECFDF5] text-[#059669]',
    tag: 'SECURITY',
    tagBg: 'bg-[#ECFDF5] text-[#047857]',
    meta: '5-Role RBAC',
    title: 'NID KYC Gates & Multi-Tenant Workspace Isolation',
  },
  {
    icon: Smartphone,
    iconBg: 'bg-[#FFFBEB] text-[#D97706]',
    tag: 'PORTAL',
    tagBg: 'bg-[#FFFBEB] text-[#B45309]',
    meta: 'Join Code & QR',
    title: 'Mobile-First Resident Portal with bKash & Nagad',
  },
  {
    icon: FileText,
    iconBg: 'bg-[#EFF6FF] text-[#2563EB]',
    tag: 'PDF SUITE',
    tagBg: 'bg-[#EFF6FF] text-[#1D4ED8]',
    meta: '4 Official Formats',
    title: 'Invoices, Receipts, Agreements & Move-Out Settlements',
  },
];

const PRICING_TIERS = [
  {
    id: 'starter',
    name: 'Starter',
    units: 'Up to 20 units',
    setup: '৳12,000',
    monthly: '৳1,000',
    yearly: '৳10,000',
    description: 'Single-building owners moving off paper registers and Excel.',
    featured: false,
    items: [
      'Buildings, floors, rent roll & vacancy tracking',
      'Metered utility billing & FIFO rent collection',
      'NID KYC & Resident Portal with Join QR',
      '4 official Executive Teal PDF formats',
      'bKash, Nagad & bank maintenance renewals',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    units: 'Up to 50 units',
    setup: '৳18,000',
    monthly: '৳1,800',
    yearly: '৳18,000',
    description: 'Multi-building landlords with a property manager & field staff.',
    featured: true,
    items: [
      'Everything in Starter with zero per-tenant fees',
      'Granular Manager & Maintenance Staff RBAC',
      'Mechanics directory & auto-linked repair costs',
      'Activity audit log & lease expiry monitoring',
      'Guided onboarding for Dhaka property teams',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    units: '100+ units',
    setup: 'Custom',
    monthly: 'Custom',
    yearly: 'Custom',
    description: 'Real estate portfolios requiring custom migration & SLA.',
    featured: false,
    items: [
      'Unlimited buildings & high-volume units',
      'Custom branding, domain & storage quotas',
      'Legacy Excel & register migration help',
      'SMTP / Resend email delivery setup',
      'Priority support & annual SLA',
    ],
  },
];

const DEMO_ROLES = [
  { role: 'Owner', scope: 'Full portfolio, billing, staff & QR' },
  { role: 'Manager', scope: 'Delegated leasing, meters & dues' },
  { role: 'Maintenance Staff', scope: 'Tickets, mechanics & notices' },
  { role: 'Tenant', scope: 'Lease PDF, bills & HB-AZIZUL' },
  { role: 'Super Admin', scope: 'Licensing & TrxID renewals' },
];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState('yearly');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState('Growth');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', units: '' });

  const workspaceRoute = getDefaultRouteForUser(user);

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openSetupModal = (tierName) => {
    setSelectedTier(tierName);
    setInquirySubmitted(false);
    setSetupModalOpen(true);
  };

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    setInquirySubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#0F172A] overflow-x-clip">
      {/* 1. Clean White Sticky Navbar */}
      <header className="sticky top-0 z-40 h-[68px] bg-white/95 backdrop-blur-md border-b border-[#EEF2F6]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-[16px] font-bold text-[#0F172A] leading-tight tracking-tight">
                HomeBase
              </div>
              <div className="text-[10px] font-medium text-[#64748B] leading-tight hidden sm:block">
                Apartment Management System
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#475569]">
            {[
              ['home', 'Home'],
              ['portals', 'Portals'],
              ['features', 'Features'],
              ['pricing', 'Pricing'],
              ['live-demo', 'Live Demo'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className="hover:text-[#147A6E] transition-colors"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated && user ? (
              <Link
                to={workspaceRoute}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors shadow-sm"
              >
                Open Workspace <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?join=HB-AZIZUL"
                  className="inline-flex items-center h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] text-[13px] font-medium transition-colors"
                >
                  Resident Join
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors shadow-sm"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden h-9 w-9 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#0F172A]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#EEF2F6] px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1">
              {[
                ['home', 'Home'],
                ['portals', 'Portals'],
                ['features', 'Features'],
                ['pricing', 'Pricing'],
                ['live-demo', 'Live Demo'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  className="text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[#475569] hover:bg-[#F4F7FA] hover:text-[#147A6E]"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-[#EEF2F6] flex flex-col gap-2">
              {isAuthenticated && user ? (
                <Link
                  to={workspaceRoute}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#147A6E] text-white text-sm font-semibold"
                >
                  Open Workspace <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-xl bg-[#147A6E] text-white text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register?join=HB-AZIZUL"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-xl border border-[#E2E8F0] text-[#0F172A] text-sm font-medium"
                  >
                    Resident Join
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Photographic Full-Bleed Hero Banner */}
      <section
        id="home"
        className="relative bg-gradient-to-br from-[#0E2424] via-[#122D2D] to-[#17403C] text-white overflow-hidden scroll-mt-16"
      >
        <img
          src={HERO_IMAGE}
          alt="Modern residential apartment building exterior"
          loading="eager"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0E2424]/92 via-[#122D2D]/78 to-[#122D2D]/30"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20 pb-28 sm:pb-32">
          <div className="max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 px-3.5 py-1.5 text-[12px] font-medium text-[#E6F4F2]">
              <span className="h-2 w-2 rounded-full bg-[#17CF97]" />
              Built for Bangladesh Residential Properties
            </span>

            <h1 className="text-[38px] sm:text-[54px] font-extrabold leading-[1.06] tracking-[-0.025em]">
              <span className="block text-white">Welcome to</span>
              <span className="block text-[#17CF97]">HomeBase</span>
            </h1>

            <p className="text-[15.5px] sm:text-[17.5px] text-[#E2EFEF] leading-relaxed max-w-xl">
              Multi-building rent collection, metered utility billing, NID-verified resident portals, and official PDF receipts — unified in one modern platform.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => scrollTo('portals')}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors shadow-lg shadow-[#0E2424]/30"
              >
                Explore Portals
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/register?join=HB-AZIZUL"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/25 text-white text-[14px] font-semibold transition-colors"
              >
                <KeyRound className="h-4 w-4 text-[#17CF97]" />
                Join with Code
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 max-w-xl">
              {[
                { val: '5 Roles', label: 'Role-Based Access' },
                { val: '4 PDF Formats', label: 'Official Statements' },
                { val: 'BDT (৳)', label: 'Lakh Formatting' },
                { val: '100% Isolated', label: 'Multi-Tenant Data' },
              ].map((stat) => (
                <div key={stat.val}>
                  <div className="text-[20px] sm:text-[22px] font-bold text-[#17CF97] leading-tight tabular-nums">
                    {stat.val}
                  </div>
                  <div className="text-[11.5px] text-[#C2D8D8] mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three Overlapping Floating Portal Cards */}
      <section
        id="portals"
        className="max-w-6xl w-full mx-auto px-4 sm:px-6 -mt-12 relative z-10 scroll-mt-24"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PORTAL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:shadow-[0_12px_30px_-6px_rgba(18,45,45,0.12)] p-6 transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`h-12 w-12 rounded-xl flex items-center justify-center ${card.squircleClass}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-[17px] font-bold text-[#0F172A]">{card.title}</h2>
                  <p className="mt-1.5 text-[13.5px] text-[#64748B] leading-relaxed">
                    {card.description}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[#147A6E] group-hover:translate-x-0.5 transition-transform">
                  {card.ctaLabel}
                  <ChevronRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Two-Column Mid Section: Highlights + Modern Living Photo */}
      <section
        id="features"
        className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Core Capabilities & Highlights */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight">
                Core Capabilities &amp; Highlights
              </h2>
              <Link
                to="/login"
                className="text-[13px] font-semibold text-[#147A6E] hover:underline inline-flex items-center gap-0.5 shrink-0"
              >
                View Live <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-4 flex items-center gap-4 hover:border-[#147A6E]/25 transition-colors"
                  >
                    <div
                      className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider ${item.tagBg}`}
                        >
                          {item.tag}
                        </span>
                        <span className="text-[11.5px] text-[#64748B]">{item.meta}</span>
                      </div>
                      <h3 className="mt-1 text-[14.5px] font-bold text-[#0F172A] leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Modern Living & Operations Photo Card */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight">
                Modern Living &amp; Operations
              </h2>
              <button
                type="button"
                onClick={() => scrollTo('pricing')}
                className="text-[13px] font-semibold text-[#147A6E] hover:underline inline-flex items-center gap-0.5 shrink-0"
              >
                Plans <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0E2424] to-[#17403C] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.08)] border border-[#EEF2F6] min-h-[336px] flex items-end">
              <img
                src={INTERIOR_IMAGE}
                alt="Modern residential apartment living space"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0E2424]/92 via-[#0E2424]/40 to-transparent"
              />
              <div className="relative p-6 sm:p-7 text-white space-y-1.5">
                <span className="inline-flex items-center rounded-full bg-[#17CF97]/20 border border-[#17CF97]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#17CF97]">
                  Dhaka Residential Standard
                </span>
                <h3 className="text-[21px] sm:text-[23px] font-bold leading-snug">
                  Automated Rent &amp; Utility Ledger
                </h3>
                <p className="text-[13.5px] text-[#D8E7E7] max-w-md">
                  Zero manual registers, instant official PDF receipts, and complete deposit transparency from move-in to settlement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Pricing & Live Demo Band */}
      <section id="pricing" className="bg-white border-t border-[#EEF2F6] py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-[28px] sm:text-[32px] font-bold text-[#0F172A] tracking-tight">
              Simple Setup + Maintenance Pricing
            </h2>
            <p className="text-[14.5px] text-[#64748B]">
              Transparent Bangladesh licensing with zero hidden per-tenant fees. Renew anytime via bKash, Nagad, or bank transfer.
            </p>
            <div className="pt-2 inline-flex rounded-xl border border-[#EEF2F6] bg-[#F4F7FA] p-1">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-[#147A6E] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Yearly · Save 2 Months
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_TIERS.map((tier) => {
              const rate =
                tier.monthly === 'Custom'
                  ? 'Custom'
                  : billingCycle === 'yearly'
                  ? tier.yearly
                  : tier.monthly;
              const suffix =
                tier.monthly === 'Custom' ? '' : billingCycle === 'yearly' ? '/yr' : '/mo';

              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl bg-white p-6 flex flex-col justify-between transition-shadow ${
                    tier.featured
                      ? 'border-2 border-[#147A6E] shadow-[0_12px_32px_-8px_rgba(20,122,110,0.2)] relative'
                      : 'border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)]'
                  }`}
                >
                  {tier.featured && (
                    <span className="absolute -top-3 right-6 rounded-full bg-[#147A6E] text-white text-[11px] font-bold px-3 py-0.5 shadow-sm">
                      Most Popular
                    </span>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[18px] font-bold text-[#0F172A]">{tier.name}</h3>
                      <span className="rounded-full bg-[#E6F4F2] text-[#0F766E] text-[11px] font-semibold px-2.5 py-0.5">
                        {tier.units}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] text-[#64748B]">{tier.description}</p>

                    <div className="my-5 p-4 rounded-xl bg-[#F4F7FA] space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] text-[#64748B]">One-time setup</span>
                        <span className="text-[20px] font-bold text-[#0F172A] tabular-nums">
                          {tier.setup}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] text-[#64748B]">Maintenance</span>
                        <span className="text-[16px] font-bold text-[#147A6E] tabular-nums">
                          {rate}
                          {suffix && (
                            <span className="text-[12px] font-normal text-[#64748B]">{suffix}</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-[13px] text-[#334155]">
                      {tier.items.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupModal(tier.name)}
                    className={`mt-7 w-full h-10 rounded-xl text-[13.5px] font-semibold transition-colors ${
                      tier.featured
                        ? 'bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                        : 'border border-[#D4DCDF] bg-white hover:bg-[#F4F7FA] text-[#147A6E]'
                    }`}
                  >
                    Request Setup
                  </button>
                </div>
              );
            })}
          </div>

          {/* 5-Role Live Demo Strip */}
          <div
            id="live-demo"
            className="rounded-2xl bg-[#F4F7FA] border border-[#EEF2F6] p-6 sm:p-7 space-y-5 scroll-mt-24"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-[19px] font-bold text-[#0F172A]">
                  Try All 5 Roles in the Live Demo
                </h3>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  Pre-seeded workspace ready to inspect. Use Join Code{' '}
                  <code className="font-mono font-bold text-[#0F766E] bg-white px-2 py-0.5 rounded border border-[#E2E8F0]">
                    HB-AZIZUL
                  </code>{' '}
                  for resident self-onboarding.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors"
                >
                  Open Demo Sign-In <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/super-admin/login"
                  className="inline-flex items-center h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] text-[13px] font-medium transition-colors"
                >
                  Super Admin
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {DEMO_ROLES.map((item) => (
                <div
                  key={item.role}
                  className="bg-white rounded-xl border border-[#EEF2F6] p-3.5 shadow-sm"
                >
                  <div className="text-[13px] font-bold text-[#0F172A]">{item.role}</div>
                  <div className="text-[11.5px] text-[#64748B] mt-0.5 leading-snug">
                    {item.scope}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Clean #122D2D Multi-Column Footer */}
      <footer className="mt-auto bg-[#122D2D] text-[#C2D8D8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon className="h-7 w-7 shrink-0" />
              <span className="text-[16px] font-bold text-white">HomeBase</span>
            </div>
            <p className="text-[12.5px] text-[#84A7A7] leading-relaxed max-w-xs">
              Structured rent collection, metered utility billing, and NID-verified resident portals built for Bangladesh residential buildings.
            </p>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">Quick Links</h4>
            <ul className="space-y-1.5 text-[#A5C2C2]">
              <li>
                <button type="button" onClick={() => scrollTo('home')} className="hover:text-white">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('features')} className="hover:text-white">
                  Features
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('pricing')} className="hover:text-white">
                  Pricing
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('live-demo')} className="hover:text-white">
                  Live Demo
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">Portals</h4>
            <ul className="space-y-1.5 text-[#A5C2C2]">
              <li>
                <Link to="/login" className="hover:text-white">
                  Owner &amp; Manager Login
                </Link>
              </li>
              <li>
                <Link to="/register?join=HB-AZIZUL" className="hover:text-white">
                  Resident Join (HB-AZIZUL)
                </Link>
              </li>
              <li>
                <Link to="/super-admin/login" className="hover:text-white">
                  Super Admin Control
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">Contact</h4>
            <ul className="space-y-2 text-[#A5C2C2]">
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <span>Dhaka, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <span>onboarding@homebase.com.bd</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <span>+880 1XXX-XXXXXX</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#1D4040]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-center text-[12px] text-[#84A7A7]">
            © 2026 HomeBase · Residential Property Management, Dhaka. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Request Setup Modal */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#EEF2F6] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-bold text-[#0F172A]">
              Request {selectedTier} Setup
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#64748B]">
              Leave your details for a Dhaka onboarding walkthrough or explore the live demo immediately.
            </DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="py-4 space-y-4">
              <div className="rounded-xl border border-[#EEF2F6] bg-[#F4F7FA] p-4 text-[13px] text-[#334155] space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#059669]">
                  <Check className="h-4 w-4" /> Inquiry Recorded
                </div>
                <p>
                  Thanks, {inquiryForm.name}. Our onboarding desk will follow up regarding the{' '}
                  <strong>{selectedTier}</strong> plan.
                </p>
                <p className="font-mono text-[12px] text-[#0F172A] pt-1">
                  WhatsApp: +880 1XXX-XXXXXX · onboarding@homebase.com.bd
                </p>
              </div>
              <DialogFooter className="gap-2">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-[#F4F7FA]"
                >
                  Close
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-semibold"
                >
                  Open Live Demo
                </Link>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="inq_name">Full Name</Label>
                <Input
                  id="inq_name"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                  placeholder="Md. Rafiqul Islam"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_phone">Phone / WhatsApp</Label>
                <Input
                  id="inq_phone"
                  required
                  value={inquiryForm.phone}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_units">Buildings &amp; Approx. Units</Label>
                <Input
                  id="inq_units"
                  value={inquiryForm.units}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, units: e.target.value })}
                  placeholder="2 buildings, 24 flats in Uttara"
                />
              </div>
              <p className="text-[11.5px] text-[#64748B]">
                Dhaka onboarding desk (placeholder): +880 1XXX-XXXXXX · onboarding@homebase.com.bd
              </p>
              <DialogFooter className="gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-[#F4F7FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-semibold"
                >
                  Submit Request
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
