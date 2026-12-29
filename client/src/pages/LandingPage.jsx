import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Building2,
  Receipt,
  ShieldCheck,
  Wrench,
  FileText,
  Lock,
  CheckCircle2,
  ArrowRight,
  Menu,
  X,
  Users,
  UserCheck,
  Home,
  KeyRound,
  Ban,
  Crown,
  Phone,
  Mail,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Building2,
    title: 'Multi-Building, Floor & Unit Registry',
    description:
      'Organize every property with structured BLD- and UNT- codes, occupancy bars, base rent schedules, and real vacancy-loss tracking.',
    badge: 'Portfolio',
  },
  {
    icon: Receipt,
    title: 'Automated Rent, Meters & FIFO Billing',
    description:
      'Generate monthly invoices with electricity/gas sub-meter readings, service charges, late-fee rules, and oldest-first FIFO payment allocation.',
    badge: 'Billing',
  },
  {
    icon: ShieldCheck,
    title: 'NID KYC, Join Codes & Resident Portal',
    description:
      'Onboard prospective tenants privately using your Workspace Join Code & QR. Verify NID documents before unlocking their mobile-first portal.',
    badge: 'Security',
  },
  {
    icon: Wrench,
    title: 'Maintenance, Mechanics & Expenses',
    description:
      'Assign repair tickets to your mechanic directory, track make-ready unit turnarounds, and auto-link completed repair bills to property expenses.',
    badge: 'Operations',
  },
  {
    icon: FileText,
    title: 'Official Executive Teal PDFs',
    description:
      'Export branded invoices, money receipts, tenancy agreement summaries, and itemized final move-out settlement statements in one click.',
    badge: 'Documents',
  },
  {
    icon: Lock,
    title: '5-Role Access & Workspace Isolation',
    description:
      'Delegate tasks safely across Owners, Managers, Maintenance Staff, Tenants, and Super Admin with strict tenant-scoped server guards.',
    badge: 'RBAC',
  },
];

const ROLES = [
  {
    id: 'owner',
    label: 'Property Owner',
    badge: 'Full Workspace Control',
    route: '/dashboard',
    icon: Crown,
    summary:
      'Full visibility across buildings, units, financial reports, staff permissions, Workspace Join Codes, and maintenance license renewals.',
    capabilities: [
      'Manage buildings, floors, units, rent rolls, and vacancy loss',
      'Generate monthly invoices, void receipts, and configure bill types',
      'Approve/reject tenant NID KYC applications & issue portal invites',
      'Delegate 13 granular permission codes to Property Managers',
      'Customize & share Workspace Join Code / QR for private onboarding',
    ],
    boundaries: [
      'Strictly isolated to own buildings, residents, and ledger records',
      'Cannot access other landlords’ workspaces or Super Admin controls',
    ],
  },
  {
    id: 'manager',
    label: 'Property Manager',
    badge: 'Delegated Operations',
    route: '/buildings · /billing',
    icon: Users,
    summary:
      'Day-to-day operational partner granted only the exact RBAC permission codes the Property Owner enables.',
    capabilities: [
      'Handle assigned buildings, unit updates, and tenant KYC reviews',
      'Record monthly sub-meter readings and collect FIFO rent payments',
      'Manage move-in wizards, renewals, and move-out settlements',
      'View aging dues and financial summaries (when report.view is enabled)',
    ],
    boundaries: [
      'Blocked from Staff & Roles management (no staff.manage delegation)',
      'Blocked from License settings, Activity Log, and Bill Type overrides',
    ],
  },
  {
    id: 'maintenance',
    label: 'Maintenance Staff',
    badge: 'Service Desk Only',
    route: '/operations/maintenance',
    icon: Wrench,
    summary:
      'Focused field operations view for resolving resident tickets, tracking mechanics, and publishing building advisories.',
    capabilities: [
      'View, update, and resolve unit & building maintenance tickets',
      'Manage mechanic contacts and track repair turnaround costs',
      'Respond to resident complaints using scoped target lists',
      'Read and post building maintenance notices & schedules',
    ],
    boundaries: [
      'Blocked (403) from invoices, payments, rent rolls, and financial reports',
      'Blocked (403) from full tenant KYC dossiers, staff, and audit logs',
    ],
  },
  {
    id: 'tenant',
    label: 'Tenant / Resident',
    badge: 'Mobile-First Portal',
    route: '/portal/dashboard',
    icon: Home,
    summary:
      'Self-service portal for verified residents to check monthly dues, download official PDFs, inspect meter readings, and log repair requests.',
    capabilities: [
      'Join via landlord’s Workspace Join Code or QR code link',
      'Upload NID/passport & photo for secure manager verification',
      'Download own invoices, money receipts, and tenancy agreement PDFs',
      'Track transparent monthly meter consumption & deposit ledger',
    ],
    boundaries: [
      'Blocked (403) from all workspace admin lists and notices endpoints',
      'Strict IDOR protection: can only read own invoices, receipts, and leases',
    ],
  },
  {
    id: 'superadmin',
    label: 'Super Admin',
    badge: 'Platform Licensing',
    route: '/super-admin',
    icon: UserCheck,
    summary:
      'Dedicated platform control panel for onboarding commercial landlord clients, managing licenses, and approving bKash/Nagad renewals.',
    capabilities: [
      'Provision new Property Owner workspaces with default categories & Join Code',
      'Track active, grace-period, read-only, and suspended client licenses',
      'Verify and approve bKash / Nagad / Bank maintenance renewal TrxIDs',
      'Monitor platform-wide setup & recurring maintenance revenue',
    ],
    boundaries: [
      'Separate dedicated sign-in route at /super-admin/login',
      'Operates on licensing & billing metadata only',
    ],
  },
];

const PRICING_TIERS = [
  {
    id: 'starter',
    name: 'Starter',
    units: 'Up to 20 units',
    setup: '৳12,000',
    monthly: '৳1,000',
    yearly: '৳10,000/year (Save 2 months)',
    popular: false,
    description: 'Ideal for single-building landlords moving off paper ledgers and Excel.',
    features: [
      'Up to 20 residential units',
      'Buildings, floors, rent roll & occupancy',
      'Metered utility billing & FIFO payments',
      'NID KYC & Resident Portal + Join QR',
      'Official PDF invoices, receipts & leases',
      'bKash / Nagad manual license renewal',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    units: 'Up to 50 units',
    setup: '৳18,000',
    monthly: '৳1,800',
    yearly: '৳18,000/year (Save 2 months)',
    popular: true,
    description: 'Built for growing multi-building owners with dedicated property managers.',
    features: [
      'Up to 50 residential units across buildings',
      'Everything in Starter with zero per-tenant fees',
      'Granular Manager & Maintenance Staff RBAC',
      'Mechanics directory & auto-linked expenses',
      'Move-out settlement PDFs & audit trail',
      'Priority WhatsApp onboarding support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    units: '100+ units & multi-building portfolios',
    setup: 'Custom',
    monthly: 'Custom',
    yearly: 'Dedicated annual SLA & support',
    popular: false,
    description: 'Tailored deployment for real estate groups and commercial housing estates.',
    features: [
      '100+ units with unlimited buildings',
      'Custom branding, domain & storage limits',
      'Dedicated data migration from Excel/legacy',
      'Role-scoped staff training for Dhaka teams',
      'Direct email/SMTP & Resend setup included',
      'Priority SLA & feature consultation',
    ],
  },
];

const DEMO_PERSONAS = [
  { role: 'Property Owner', desc: 'Full portfolio, billing, KYC, staff & Join Code QR', badge: 'OWNER' },
  { role: 'Property Manager', desc: 'Delegated leasing, meters & payment collection', badge: 'MANAGER' },
  { role: 'Maintenance Staff', desc: 'Scoped tickets, mechanics & building notices', badge: 'STAFF' },
  { role: 'Tenant / Resident', desc: 'Invoices, receipts, lease PDF & Join Code HB-AZIZUL', badge: 'TENANT' },
];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRoleId, setActiveRoleId] = useState('owner');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState('Growth');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    phone: '',
    buildings: '',
  });

  const activeRole = ROLES.find((r) => r.id === activeRoleId) || ROLES[0];
  const ActiveRoleIcon = activeRole.icon;
  const workspaceRoute = getDefaultRouteForUser(user);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#0F172A]">
      {/* 1. Sticky Top Navbar */}
      <header className="sticky top-0 z-40 h-[64px] bg-[#122D2D]/95 backdrop-blur border-b border-[#234949]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-[15px] font-bold text-white leading-tight tracking-tight">
                HomeBase
              </div>
              <div className="text-[10px] text-[#84A7A7] leading-tight hidden sm:block">
                Apartment Management System
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#C2D8D8]">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('roles')}
              className="hover:text-white transition-colors"
            >
              Roles
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-white transition-colors"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('live-demo')}
              className="hover:text-white transition-colors"
            >
              Live Demo
            </button>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {isAuthenticated && user ? (
              <Button
                asChild
                size="sm"
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold gap-1.5"
              >
                <Link to={workspaceRoute}>
                  Go to Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="bg-transparent border-[#2F6161] text-[#E2F1F1] hover:bg-[#1A3E3E] hover:text-white"
                >
                  <Link to="/register">Resident Join</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold"
                >
                  <Link to="/login">Sign In</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden h-9 w-9 rounded-lg border border-[#244D4D] flex items-center justify-center text-[#C2D8D8] hover:bg-[#1A3E3E] hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#122D2D] border-b border-[#234949] px-4 py-4 space-y-3 shadow-xl">
            <div className="flex flex-col space-y-1 text-[13.5px] font-medium text-[#C2D8D8]">
              {[
                ['features', 'Features'],
                ['roles', 'Roles'],
                ['pricing', 'Pricing'],
                ['live-demo', 'Live Demo'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  className="text-left px-3 py-2 rounded-lg hover:bg-[#1A3E3E] hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#234949] flex flex-col gap-2">
              {isAuthenticated && user ? (
                <Button
                  asChild
                  className="w-full bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold gap-1.5"
                >
                  <Link to={workspaceRoute} onClick={() => setMobileMenuOpen(false)}>
                    Go to Workspace <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    asChild
                    className="w-full bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold"
                  >
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      Sign In
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full bg-transparent border-[#2F6161] text-[#E2F1F1] hover:bg-[#1A3E3E] hover:text-white"
                  >
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                      Resident Join
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="bg-[#122D2D] text-white border-b border-[#234949]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#183939] border border-[#244D4D] px-3.5 py-1 text-[11.5px] font-semibold text-[#17CF97]">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Residential Landlords in Bangladesh
            </span>

            <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.15] tracking-[-0.02em] text-white">
              Manage Buildings, Rent &amp; Residents Without Spreadsheets.
            </h1>

            <p className="text-[15px] sm:text-[16px] text-[#C2D8D8] leading-relaxed max-w-xl">
              Multi-building rent collection, metered utility billing, NID-verified resident onboarding, maintenance tracking, and official PDF receipts — all in one clean system built for Dhaka property owners.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <Button
                asChild
                size="lg"
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold gap-2 px-6"
              >
                <Link to="/login">
                  Try Live Demo <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-transparent border-[#2F6161] text-white hover:bg-[#1A3E3E] hover:text-white gap-2"
              >
                <Link to="/register?join=HB-AZIZUL">
                  <KeyRound className="h-4 w-4 text-[#17CF97]" />
                  Join as Resident
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[12px] text-[#84A7A7]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#17CF97]" />
                Demo Join Code: <code className="font-mono font-bold text-[#E2F1F1]">HB-AZIZUL</code>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#17CF97]" />
                BDT ৳ &amp; bKash/Nagad Ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#17CF97]" />
                5 Role-Based Portals
              </span>
            </div>
          </div>

          {/* Right Miniature Executive Teal Portfolio Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[12px] bg-white text-[#0F172A] border border-[#E5EAEB] shadow-2xl overflow-hidden">
              {/* Preview Topbar */}
              <div className="px-4 py-3 bg-[#F8FAFB] border-b border-[#E5EAEB] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-[#0F766E] bg-[#E6F4F2] px-1.5 py-0.5 rounded border border-[#147A6E]/20">
                      BLD-001
                    </span>
                    <span className="text-[12.5px] font-bold text-[#0F172A] truncate">
                      GreenView Residency
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#64748B] mt-0.5">Banani, Dhaka · Dec 2026</p>
                </div>
                <span className="shrink-0 inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 tabular-nums">
                  94.4% Occupied
                </span>
              </div>

              <div className="p-4 space-y-4">
                {/* KPI Chips */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-2.5">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                      Rent Roll
                    </div>
                    <div className="text-[14px] font-bold text-[#0F172A] tabular-nums mt-1">
                      ৳4,25,000
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-2.5">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                      Collected
                    </div>
                    <div className="text-[14px] font-bold text-[#059669] tabular-nums mt-1">
                      91.2%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-2.5">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                      Units
                    </div>
                    <div className="text-[14px] font-bold text-[#0F766E] tabular-nums mt-1">
                      17 / 18
                    </div>
                  </div>
                </div>

                {/* Occupancy Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#475569]">Portfolio Occupancy</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">17 Occupied · 1 Vacant</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E5EAEB] overflow-hidden">
                    <div className="h-full w-[94.4%] rounded-full bg-[#147A6E]" />
                  </div>
                </div>

                {/* Ledger Rows */}
                <div className="space-y-2 pt-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Recent Activity
                  </div>
                  {[
                    {
                      code: 'INV-202612-0014',
                      meta: 'Unit A-1 · Rent + Electricity',
                      amount: '৳26,500',
                      pill: 'PAID · bKash',
                      pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    },
                    {
                      code: 'MR-202612-0042',
                      meta: 'Unit B-3 · Money Receipt',
                      amount: '৳22,000',
                      pill: 'Nagad',
                      pillClass: 'bg-amber-50 text-amber-700 border-amber-200',
                    },
                    {
                      code: 'AGR-0055',
                      meta: 'Tenancy Summary & Terms',
                      amount: 'Active',
                      pill: 'PDF Ready',
                      pillClass: 'bg-[#E6F4F2] text-[#0F766E] border-[#147A6E]/25',
                    },
                  ].map((row) => (
                    <div
                      key={row.code}
                      className="rounded-lg border border-[#E5EAEB] px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-[#0F172A] text-[11px]">
                          {row.code}
                        </div>
                        <div className="text-[10.5px] text-[#64748B] truncate">{row.meta}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-[#0F172A] tabular-nums">{row.amount}</div>
                        <span
                          className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9.5px] font-semibold border mt-0.5 ${row.pillClass}`}
                        >
                          {row.pill}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Core Features Grid */}
      <section id="features" className="scroll-mt-16 max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <Badge className="bg-[#E6F4F2] text-[#0F766E] border border-[#147A6E]/20 hover:bg-[#E6F4F2] mb-3">
            Core Capabilities
          </Badge>
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A] tracking-tight">
            Everything needed to run residential buildings cleanly
          </h2>
          <p className="text-[14px] text-[#64748B] mt-2 leading-relaxed">
            Purpose-built workflows for Bangladesh landlords — from meter readings and deposit ledgers to NID verification and printable legal summaries.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col justify-between hover:border-[#147A6E]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <div className="h-9 w-9 rounded-lg bg-[#E6F4F2] text-[#147A6E] flex items-center justify-center">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] bg-[#F8FAFB] border border-[#E5EAEB] px-2 py-0.5 rounded">
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="text-[14.5px] font-bold text-[#0F172A] leading-snug">
                    {feat.title}
                  </h3>
                  <p className="text-[12.5px] text-[#64748B] mt-2 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Interactive 5-Role Architecture Showcase */}
      <section id="roles" className="scroll-mt-16 bg-white border-y border-[#E5EAEB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-8">
            <Badge className="bg-[#E6F4F2] text-[#0F766E] border border-[#147A6E]/20 hover:bg-[#E6F4F2] mb-3">
              5-Role Architecture
            </Badge>
            <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A] tracking-tight">
              Right access for every person in your property
            </h2>
            <p className="text-[14px] text-[#64748B] mt-2">
              Explore what each role sees, what actions they can run, and the exact server-side boundaries protecting tenant and financial data.
            </p>
          </div>

          {/* Role Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isActive = role.id === activeRoleId;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setActiveRoleId(role.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold border transition-colors ${
                    isActive
                      ? 'bg-[#147A6E] text-white border-[#147A6E] shadow-sm'
                      : 'bg-[#F8FAFB] text-[#334155] border-[#E5EAEB] hover:border-[#147A6E]/40 hover:bg-white'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-[#147A6E]'}`} />
                  {role.label}
                </button>
              );
            })}
          </div>

          {/* Active Role Detail Card */}
          <div className="rounded-[10px] border border-[#E5EAEB] bg-[#F8FAFB] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-lg bg-[#122D2D] text-[#17CF97] flex items-center justify-center shrink-0">
                  <ActiveRoleIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[17px] font-bold text-[#0F172A] leading-tight">
                    {activeRole.label}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#0F766E]">
                    {activeRole.badge}
                  </span>
                </div>
              </div>
              <p className="text-[13px] text-[#475569] leading-relaxed">{activeRole.summary}</p>
              <div className="pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block mb-1">
                  Primary Workspace Route
                </span>
                <code className="inline-flex items-center rounded-md bg-white border border-[#E5EAEB] px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[#0F766E]">
                  {activeRole.route}
                </code>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-2.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                Key Responsibilities
              </h4>
              <ul className="space-y-2 text-[12.5px] text-[#334155]">
                {activeRole.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-2.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#D63333]">
                Security Boundaries
              </h4>
              <ul className="space-y-2 text-[12.5px] text-[#475569]">
                {activeRole.boundaries.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <Ban className="h-4 w-4 text-[#D63333] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Commercial Pricing Section */}
      <section id="pricing" className="scroll-mt-16 max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <Badge className="bg-[#E6F4F2] text-[#0F766E] border border-[#147A6E]/20 hover:bg-[#E6F4F2] mb-3">
            Transparent Local Pricing
          </Badge>
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A] tracking-tight">
            One-time setup + affordable maintenance
          </h2>
          <p className="text-[14px] text-[#64748B] mt-2">
            Zero per-tenant hidden fees. Built around Bangladesh property budgets with simple bKash, Nagad, or Bank maintenance renewals.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`bg-white rounded-[10px] p-6 flex flex-col justify-between relative ${
                tier.popular
                  ? 'border-2 border-[#147A6E] shadow-lg'
                  : 'border border-[#E5EAEB]'
              }`}
            >
              {tier.popular && (
                <span className="absolute -top-3 right-5 inline-flex items-center rounded-full bg-[#147A6E] text-white text-[10.5px] font-bold px-3 py-0.5 shadow-sm">
                  Most Popular
                </span>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[17px] font-bold text-[#0F172A]">{tier.name}</h3>
                  <span className="text-[11px] font-semibold text-[#0F766E] bg-[#E6F4F2] px-2 py-0.5 rounded">
                    {tier.units}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#64748B] mt-2">{tier.description}</p>

                <div className="my-5 py-4 border-y border-[#E5EAEB] space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11.5px] text-[#64748B]">One-Time Setup</span>
                    <span className="text-[20px] font-bold text-[#0F172A] tabular-nums">
                      {tier.setup}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11.5px] text-[#64748B]">Maintenance</span>
                    <span className="text-[15px] font-bold text-[#147A6E] tabular-nums">
                      {tier.monthly}
                      {tier.monthly !== 'Custom' && (
                        <span className="text-[11.5px] font-normal text-[#64748B]">/month</span>
                      )}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748B] text-right">{tier.yearly}</div>
                </div>

                <ul className="space-y-2.5 text-[12.5px] text-[#334155]">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 flex flex-col gap-2">
                <Button
                  type="button"
                  onClick={() => openSetupModal(tier.name)}
                  className={
                    tier.popular
                      ? 'w-full bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold'
                      : 'w-full bg-[#122D2D] hover:bg-[#1A3E3E] text-white font-semibold'
                  }
                >
                  Request Setup / Demo
                </Button>
                <Button asChild variant="outline" size="sm" className="w-full border-[#E5EAEB]">
                  <Link to="/login">Try Live Demo</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Live Demo Quick-Access Strip */}
      <section id="live-demo" className="scroll-mt-16 max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0F172A]">
                Ready to explore the live system?
              </h2>
              <p className="text-[13px] text-[#64748B] mt-1">
                Pre-seeded demo accounts are ready on the sign-in screen — no credit card or setup needed.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                asChild
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white font-semibold gap-1.5"
              >
                <Link to="/login">
                  Open Demo Sign-In <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-[#E5EAEB]">
                <Link to="/register?join=HB-AZIZUL">Test Resident Onboarding</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DEMO_PERSONAS.map((p) => (
              <div
                key={p.badge}
                className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[#0F172A]">{p.role}</span>
                  <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#E6F4F2] text-[#0F766E] border border-[#147A6E]/20">
                    {p.badge}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#64748B] leading-snug">{p.desc}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5EAEB] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B]">
            <span>
              Resident self-onboarding Join Code:{' '}
              <code className="font-mono font-bold text-[#0F766E] bg-[#E6F4F2] px-2 py-0.5 rounded">
                HB-AZIZUL
              </code>
            </span>
            <Link
              to="/super-admin/login"
              className="font-medium text-[#475569] hover:text-[#147A6E] hover:underline"
            >
              Platform Super Admin Login &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Executive Dark-Teal Footer */}
      <footer className="mt-auto bg-[#122D2D] text-[#C2D8D8] border-t border-[#234949]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-sm">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon className="h-7 w-7 shrink-0" />
              <span className="text-[15px] font-bold text-white">HomeBase</span>
            </div>
            <p className="text-[12px] text-[#84A7A7] leading-relaxed">
              Multi-building rent billing, NID-verified resident onboarding, and executive PDF reporting tailored for Bangladesh landlords.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12.5px] font-medium">
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Resident Join
            </Link>
            <Link to="/super-admin/login" className="hover:text-white transition-colors">
              Super Admin
            </Link>
          </div>
        </div>

        <div className="border-t border-[#1D4040]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-[11.5px] text-[#84A7A7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>© 2026 HomeBase · Built for Residential Property Management in Bangladesh</span>
            <span>Executive Teal Platform · v1.0</span>
          </div>
        </div>
      </footer>

      {/* Request Setup / Demo Modal */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="max-w-md rounded-[14px]">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Request {selectedTier} Setup / Walkthrough
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Leave your details for Dhaka property onboarding, or reach out directly using the channels below.
            </DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="py-5 space-y-4 text-center">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-[#0F172A]">Request Noted</h4>
                <p className="text-[12.5px] text-[#64748B]">
                  Thanks, <span className="font-semibold text-[#0F172A]">{inquiryForm.name}</span>. For an immediate walkthrough of the{' '}
                  <span className="font-semibold">{selectedTier}</span> plan, you can also open the Live Demo right away.
                </p>
              </div>
              <div className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3 text-[12px] text-[#475569] space-y-1.5 text-left">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 text-[#147A6E]" />
                  <span>WhatsApp (Dhaka Onboarding): <strong>+880 1XXX-XXXXXX</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#147A6E]" />
                  <span>Email: <strong>onboarding@homebase.com.bd</strong></span>
                </div>
              </div>
              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="outline" onClick={() => setSetupModalOpen(false)}>
                  Close
                </Button>
                <Button asChild className="bg-[#147A6E] hover:bg-[#0F5E55] text-white">
                  <Link to="/login">Open Live Demo</Link>
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="inq_name">Full Name *</Label>
                <Input
                  id="inq_name"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                  placeholder="e.g. Md. Rafiqul Islam"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_phone">Phone / WhatsApp *</Label>
                <Input
                  id="inq_phone"
                  required
                  value={inquiryForm.phone}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_buildings">Buildings &amp; Approx. Units</Label>
                <Input
                  id="inq_buildings"
                  value={inquiryForm.buildings}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, buildings: e.target.value })}
                  placeholder="e.g. 2 buildings, 24 flats in Uttara"
                />
              </div>

              <div className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3 text-[11.5px] text-[#64748B] space-y-1">
                <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#147A6E]" />
                  Dhaka Onboarding Desk (Placeholder)
                </div>
                <p>WhatsApp: +880 1XXX-XXXXXX · onboarding@homebase.com.bd</p>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setSetupModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-[#147A6E] hover:bg-[#0F5E55] text-white">
                  Submit Request
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
