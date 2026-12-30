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
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  Gauge,
  Home,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Users,
  Wrench,
  X,
  ClipboardList,
  Bell,
} from 'lucide-react';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1800&q=80';
const INTERIOR_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

const COPY = {
  en: {
    brandSubtitle: 'Residential Property Platform',
    promoBadge: 'LIVE DEMO',
    promoText:
      'Pre-seeded Dhaka demo workspace ready to explore — use Join Code HB-AZIZUL for the resident portal.',
    promoCta: 'Try Demo',
    nav: [
      { id: 'features', label: 'Features' },
      { id: 'compare', label: 'Compare' },
      { id: 'portal', label: 'Resident Portal' },
      { id: 'pricing', label: 'Pricing' },
      { id: 'live-demo', label: 'Live Demo' },
    ],
    residentJoin: 'Resident Join',
    signIn: 'Sign In',
    openWorkspace: 'Open Workspace',
    heroEyebrow: 'BANGLADESH RESIDENTIAL PROPERTY SOFTWARE',
    heroSlides: [
      {
        tab: 'Billing',
        line1: 'Rent & utility bills for every flat,',
        line2: 'balanced in one ledger.',
        sub: 'Replace paper registers and spreadsheets with automated monthly invoices, meter validation, FIFO payment settlement, and instant PDF receipts.',
      },
      {
        tab: 'Resident Portal',
        line1: 'One Join Code connects residents',
        line2: 'straight to their flat.',
        sub: 'Share HB-AZIZUL or a printable QR code. Residents verify NID, check their lease, pay via bKash or Nagad, and download receipts from their phone.',
      },
      {
        tab: 'Operations',
        line1: 'Owner, manager, and field staff —',
        line2: 'each inside the right panel.',
        sub: 'Enforce 5-role permissions, track maintenance tickets with photo proof, link repair costs to building expenses, and print 4 official PDF formats.',
      },
    ],
    heroPrimaryCta: 'Try Live Demo',
    heroSecondaryCta: 'Join with HB-AZIZUL',
    heroTrust: [
      '5-Role RBAC',
      '4 Official PDFs',
      'BDT (৳) Lakh Format',
      'Multi-Tenant Isolated',
    ],
    mock: {
      browserTitle: 'HomeBase · Subash Villa · BLD-006',
      occupancyLabel: 'Occupancy',
      billedLabel: 'Billed (Dec)',
      collectedLabel: 'Collected',
      ledgerHeading: 'Recent Monthly Ledger',
      rows: [
        {
          flat: 'Flat 4B',
          id: 'INV-202612-0181',
          amount: 32680,
          status: 'UNPAID',
          tone: 'amber',
        },
        {
          flat: 'Flat 3A',
          id: 'MR-202612-0019',
          amount: 25400,
          status: 'PAID',
          tone: 'emerald',
        },
        {
          flat: 'Flat 2B',
          id: 'AGR-0055',
          amount: 28000,
          status: 'ACTIVE',
          tone: 'teal',
        },
      ],
      floatingCollectedTitle: '82% Collected',
      floatingCollectedSub: 'December rent cycle on track',
      floatingReceiptTitle: 'Receipt Issued',
      floatingReceiptSub: 'MR-202612-0019 · PDF ready',
      phoneHeader: 'Resident Portal',
      phoneCode: 'Join Code: HB-AZIZUL',
      phoneUnit: 'Flat 4B · Subash Villa',
      phoneDueLabel: 'Due Now',
      phonePayBtn: 'bKash / Nagad',
      phonePdfBtn: 'Receipt PDF',
    },
    stats: [
      { value: '5 Roles', label: 'Role-Based Panels', desc: 'Owner, Manager, Staff, Tenant & Super Admin' },
      { value: '4 PDFs', label: 'Official Statements', desc: 'Invoice, Receipt, Agreement & Settlement' },
      { value: 'BDT (৳)', label: 'Lakh Formatting', desc: 'Built specifically for Bangladesh rent rolls' },
      { value: '100% Isolated', label: 'Multi-Tenant Data', desc: 'Every landlord workspace stays strictly private' },
    ],
    bentoEyebrow: 'CORE PLATFORM',
    bentoTitle: 'Done with notebooks, receipt books, and month-end guesswork.',
    bentoSub: 'Every step from vacant flat to monthly settlement lives in one structured workflow.',
    bento: {
      billingBadge: 'MTR- · INV-',
      billingTitle: 'Monthly rent, pro-rata & metered utility billing',
      billingDesc:
        'Catch missing meter readings before invoicing. Automatically calculate mid-month pro-rata rent, previous-to-current electricity usage, and advance adjustments.',
      meterSampleLabel: 'Sample Meter Formula',
      meterSampleMath: '150 units × ৳10',
      meterSampleNote: 'Auto-added to INV-202612-0181',
      fifoBadge: 'MR- · FIFO',
      fifoTitle: 'FIFO collection & safe void audit',
      fifoDesc:
        'One payment automatically clears oldest unpaid invoices first. Mistaken entries are voided cleanly with full balance rollback — never silently deleted.',
      pdfBadge: '4 OFFICIAL PDF FORMATS',
      pdfTitle: 'Print-ready Executive Teal documents in one click',
      pdfDesc:
        'Generate structured Invoices, Money Receipts, Tenancy Agreements (AGR-), and Final Move-Out Settlements with signatures and itemized totals.',
      pdfCta: 'Preview in Live Demo',
      kycBadge: 'HB-AZIZUL · QR',
      kycTitle: 'NID verification & Workspace Join QR',
      kycDesc:
        'Share a private Join Code or QR card on WhatsApp. Review uploaded NID scans and approve tenants before activating a lease.',
      opsBadge: 'MNT- · EXP-',
      opsTitle: 'Repairs & auto-linked expenses',
      opsDesc:
        'Tenants attach repair photos, staff update progress with assigned mechanics, and closed costs post straight to building expenses.',
      barTitle: 'Also built into every workspace:',
      barTags: [
        'Notices (NTC-)',
        'Complaints (CMP-)',
        'Deposit Ledger',
        'Activity Audit (LOG-)',
        'Lease Expiry Alerts',
      ],
      barCta: 'Explore Workspace',
    },
    compareEyebrow: 'BEFORE VS. AFTER',
    compareTitle: 'Paper registers vs. running your building on HomeBase',
    compareLeftTitle: 'Paper Registers & Excel',
    compareLeftSub: 'What slows down month-end rent collection',
    compareLeftItems: [
      'Recalculating meter units and fixed utility charges by hand every month',
      'Searching WhatsApp threads or receipt books to confirm who paid',
      'Accidental duplicate bills or lost advance-deposit adjustments',
      'No private portal — tenants call repeatedly for dues and receipts',
      'Handwritten maintenance notes with no repair cost history per flat',
      'Confusing move-out deposit refunds and disputed damage deductions',
    ],
    compareRightTitle: 'HomeBase Ledger',
    compareRightSub: 'Structured control from move-in to move-out',
    compareRightItems: [
      'Missing-meter pre-checks and idempotent monthly invoice generation',
      'FIFO oldest-first payments with instant MR- receipt PDF downloads',
      'Full deposit ledger tracking Security, Advance, and settlements',
      'Self-service Resident Portal via private Join Code & printable QR',
      '4-stage maintenance tracker with photos, mechanics & expense links',
      'Atomic move-out settlement PDFs showing exact refund or balance due',
    ],
    compareTrust: [
      'Zero hidden per-tenant fees',
      'BDT (৳) lakh formatting',
      'Works cleanly on mobile & desktop',
      'Strict RBAC permission checks',
    ],
    compareCta: 'See HomeBase in Action',
    portalEyebrow: 'RESIDENT / TENANT PORTAL',
    portalTitle: 'Let residents check bills, receipts, and notices from home.',
    portalSub:
      'No more chasing phone calls for last month’s utility breakdown or lost paper receipts. Residents join only their own landlord’s building with a private Workspace Code.',
    portalBullets: [
      'Scoped onboarding with Workspace Join Code (HB-AZIZUL) or 7-day invite link',
      'Online payment sandbox supporting bKash, Nagad, Card & Bank flows with receipts',
      '4-stage repair tracker with photo upload and assigned mechanic phone link',
    ],
    portalCta: 'Join Demo as Resident',
    portalOverlayBadge: 'ACTIVE LEASE · AGR-0055',
    portalOverlayUnit: 'Flat 4B · Subash Villa',
    portalOverlayInv: 'INV-202612-0181 · Dec 2026',
    portalOverlayStatus: 'Pay via bKash / Nagad',
    portalMiniReceiptTag: 'INSTANT PDF RECEIPT',
    portalMiniReceiptTitle: 'MR-202612-0019 · Paid',
    portalMiniReceiptSub: 'Rent + utilities itemized with authorized footer',
    portalMiniRepairTag: 'REPAIR PROGRESS',
    portalMiniRepairTitle: 'MNT-0042 · In Progress',
    portalMiniRepairSub: 'Kitchen tap leak · Mechanic Kabir Hossain assigned',
    rolesEyebrow: '5-ROLE ARCHITECTURE',
    rolesTitle: 'A focused workspace for every person in the building.',
    rolesSub: 'Click any role below to inspect what they manage and the exact security boundaries enforced.',
    rolesScopeLabel: 'What they handle',
    rolesGuardLabel: 'Enforced boundaries',
    roles: [
      {
        id: 'owner',
        short: 'Owner',
        title: 'Property Owner',
        badge: 'Full Portfolio',
        summary: 'Owns buildings, reviews rent roll & NOI, approves NID KYC, and controls staff permissions.',
        handles: [
          'Create buildings, floors, flats & utility tariffs (BLD-, FLR-, UNT-)',
          'Verify tenant NID scans & activate leases with Deposit Ledger tracking',
          'Run monthly billing, monitor dues, expenses & print all 4 PDF formats',
          'Manage Workspace Join Code / QR and grant granular staff permissions',
        ],
        guards: [
          'Strictly isolated to own owner_id multi-tenant workspace',
          'Bound by active license unit cap (max_units) enforced server-side',
        ],
        ctaLabel: 'Sign In as Owner',
        to: '/login',
      },
      {
        id: 'manager',
        short: 'Manager',
        title: 'Property Manager',
        badge: 'Delegated RBAC',
        summary: 'Runs day-to-day collections, meter entries, move-ins, and tenant follow-ups assigned by the owner.',
        handles: [
          'Enter batch electricity/gas meter readings with validation checks',
          'Generate monthly invoices and record FIFO rent payments (MR-)',
          'Prepare move-in agreements and follow up on overdue dues',
          'Coordinate maintenance tickets, mechanics & building notices',
        ],
        guards: [
          'Can only open modules granted by the Owner’s RBAC checklist',
          'Cannot alter SaaS billing, license limits, or owner workspace code',
        ],
        ctaLabel: 'Sign In as Manager',
        to: '/login',
      },
      {
        id: 'staff',
        short: 'Maintenance',
        title: 'Maintenance Staff',
        badge: 'Field Operations',
        summary: 'Resolves unit repairs, views tenant-uploaded photos, updates ticket status, and logs notices.',
        handles: [
          'Open assigned repair requests (MNT-) with tenant photo thumbnails',
          'Move work orders through Open, Assigned, In Progress & Resolved',
          'Coordinate with listed plumbers, electricians & technicians (MEC-)',
          'Review complaints (CMP-) and post operational building notices',
        ],
        guards: [
          'Blocked from tenants, rent payments, invoices & financial reports (HTTP 403)',
          'Sees only operational tasks belonging to their assigned workspace',
        ],
        ctaLabel: 'Sign In as Staff',
        to: '/login',
      },
      {
        id: 'tenant',
        short: 'Tenant',
        title: 'Tenant / Resident',
        badge: 'Self-Service',
        summary: 'Mobile-friendly portal for checking active lease terms, paying monthly bills, and reporting issues.',
        handles: [
          'Apply using landlord’s Join Code (HB-AZIZUL) and upload NID once',
          'Inspect itemized bills, test Payment Sandbox & download receipt PDFs',
          'Download Tenancy Agreement PDF and inspect deposit/meter history',
          'Submit photo-backed maintenance tickets & read building notices',
        ],
        guards: [
          'Cannot view other tenants’ agreements, bills, or PDFs (HTTP 403)',
          'Cannot overwrite verified NID documents after approval',
        ],
        ctaLabel: 'Join with HB-AZIZUL',
        to: '/register?join=HB-AZIZUL',
      },
      {
        id: 'superadmin',
        short: 'Super Admin',
        title: 'Platform Super Admin',
        badge: 'SaaS Control',
        summary: 'Provisions new landlord workspaces, approves renewal TrxIDs, and monitors platform unit limits.',
        handles: [
          'Onboard new Property Owners with auto-generated Workspace Join Codes',
          'Review bKash / Nagad renewal payment TrxIDs & extend license terms',
          'Adjust max_units caps and monitor active tenant/building counts',
          'Suspend or reactivate expired workspaces cleanly',
        ],
        guards: [
          'Dedicated /super-admin/login route separate from landlord auth',
          'Operational governance only — zero clutter inside landlord workspaces',
        ],
        ctaLabel: 'Super Admin Login',
        to: '/super-admin/login',
      },
    ],
    pricingEyebrow: 'PRICING · BANGLADESH',
    pricingTitle: 'Simple Setup + Maintenance Pricing',
    pricingSub:
      'Transparent local-market licensing with zero hidden per-tenant fees. Renew anytime via bKash, Nagad, or bank transfer.',
    halfYearlyLabel: 'Half-Yearly (6 Months)',
    yearlyLabel: 'Yearly (12 Months · Save ৳)',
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
        desc: 'Single-building owners moving off paper registers and Excel.',
        featured: false,
        items: [
          'Up to 2 buildings & 20 rentable units with vacancy tracking',
          'Metered utility billing & FIFO rent collection',
          'NID KYC & Resident Portal with Join Code + QR',
          '4 official Executive Teal PDF formats',
          'bKash, Nagad & bank maintenance renewals',
        ],
      },
      {
        id: 'growth',
        name: 'Growth',
        units: 'Up to 50 units',
        setupAmount: 18000,
        halfYearlyAmount: 10000,
        yearlyAmount: 18000,
        desc: 'Multi-building landlords with a property manager & field staff.',
        featured: true,
        items: [
          'Up to 10 buildings & 50 units with zero per-tenant fees',
          'Granular Manager & Maintenance Staff RBAC',
          'Mechanics directory & auto-linked repair expenses',
          'Owner-only Deletion & Void audit trail + lease expiry alerts',
          'Workspace branding & custom Join Code management',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        units: '100+ units',
        setupAmount: null,
        halfYearlyAmount: null,
        yearlyAmount: null,
        desc: 'High-volume residential portfolios with custom capacity.',
        featured: false,
        items: [
          'Unlimited buildings & high-volume units',
          'Full RBAC team delegation & multi-building rent roll',
          'Official PDF statements (Invoices, Receipts, Leases & Settlements)',
          'Owner-only Deletion & Void snapshot audit log',
          'Dedicated onboarding & platform email configuration',
        ],
      },
    ],
    demoStripTitle: 'Test All 5 Roles in the Live Demo',
    demoStripPrefix: 'Pre-seeded workspace ready to inspect. Use Join Code',
    demoStripSuffix: 'for resident self-onboarding.',
    demoOpenBtn: 'Open Demo Sign-In',
    demoSuperBtn: 'Super Admin',
    finalCtaTitle: 'Launch HomeBase for your building in a single day.',
    finalCtaSub:
      'Explore the seeded portfolio right now or request a quick Dhaka onboarding walkthrough for your flats.',
    finalCtaPrimary: 'Try Live Demo',
    finalCtaSecondary: 'Request Onboarding',
    footerBio:
      'Structured rent collection, metered utility billing, and NID-verified resident portals built for Bangladesh residential buildings.',
    footerCols: {
      links: 'Quick Links',
      portals: 'Portals',
      contact: 'Contact',
    },
    footerPortalLinks: {
      owner: 'Owner & Manager Login',
      resident: 'Resident Join (HB-AZIZUL)',
      superAdmin: 'Super Admin Control',
    },
    footerLocation: 'Dhaka, Bangladesh',
    footerCopyright: '© 2026 HomeBase · Residential Property Management, Dhaka. All rights reserved.',
    modal: {
      titlePrefix: 'Request',
      titleSuffix: 'Setup',
      desc: 'Leave your details for a Dhaka onboarding walkthrough or explore the live demo immediately.',
      recordedTitle: 'Request Summary Ready',
      recordedPrefix: 'Thanks,',
      recordedMid: '. Your onboarding summary for the',
      recordedSuffix: 'plan is ready — copy it or open a pre-filled email draft below.',
      contactLine: 'onboarding@homebase.com.bd · Live Demo Join Code: HB-AZIZUL',
      close: 'Close',
      openDemo: 'Open Live Demo',
      nameLabel: 'Full Name',
      namePlaceholder: 'Md. Rafiqul Islam',
      phoneLabel: 'Phone / WhatsApp',
      phonePlaceholder: '017XXXXXXXX',
      unitsLabel: 'Buildings & Approx. Units',
      unitsPlaceholder: '2 buildings, 24 flats in Uttara',
      note: 'No spam — submitting prepares a copyable summary and email draft for our onboarding team.',
      cancel: 'Cancel',
      submit: 'Prepare Request',
    },
  },
  bn: {
    brandSubtitle: 'বিল্ডিং ম্যানেজমেন্ট প্ল্যাটফর্ম',
    promoBadge: 'লাইভ ডেমো',
    promoText:
      'ঢাকার আবাসিক বিল্ডিংয়ের জন্য প্রস্তুত ডেমো ওয়ার্কস্পেস — ভাড়াটিয়া পোর্টাল দেখতে জয়েন কোড HB-AZIZUL ব্যবহার করুন।',
    promoCta: 'ডেমো দেখুন',
    nav: [
      { id: 'features', label: 'ফিচার' },
      { id: 'compare', label: 'তুলনা' },
      { id: 'portal', label: 'ভাড়াটিয়া পোর্টাল' },
      { id: 'pricing', label: 'প্যাকেজ' },
      { id: 'live-demo', label: 'লাইভ ডেমো' },
    ],
    residentJoin: 'ভাড়াটিয়া জয়েন',
    signIn: 'লগইন',
    openWorkspace: 'ওয়ার্কস্পেস খুলুন',
    heroEyebrow: 'বাংলাদেশের আবাসিক বিল্ডিং ম্যানেজমেন্ট সফটওয়্যার',
    heroSlides: [
      {
        tab: 'বিল ও হিসাব',
        line1: 'পুরো বিল্ডিংয়ের ভাড়া ও বিল,',
        line2: 'এক জায়গাতেই নিখুঁত হিসাব।',
        sub: 'খাতা আর এক্সেলের ঝামেলা বাদ দিন। মাসিক ভাড়া, মিটারের বিল, পুরনো বকেয়া সমন্বয় এবং তাৎক্ষণিক PDF রসিদ সবই চলবে এক সিস্টেমে।',
      },
      {
        tab: 'ভাড়াটিয়া পোর্টাল',
        line1: 'একটি জয়েন কোডেই ভাড়াটিয়া',
        line2: 'যুক্ত হবে নিজের ফ্ল্যাটে।',
        sub: 'HB-AZIZUL কোড বা QR শেয়ার করুন। ভাড়াটিয়ারা নিজের ফোন থেকেই NID জমা, চুক্তিপত্র, বিকাশ/নগদ পেমেন্ট ও রসিদ ডাউনলোড করতে পারবে।',
      },
      {
        tab: 'টিম ও মেরামত',
        line1: 'মালিক, ম্যানেজার ও স্টাফ —',
        line2: 'প্রত্যেকের জন্য আলাদা প্যানেল।',
        sub: '৫টি রোলের নিরাপত্তা সীমা, ছবিসহ মেরামত টিকিট, অটো-লিঙ্কড খরচের হিসাব এবং ৪ ধরনের অফিসিয়াল PDF ডকুমেন্ট একসাথে।',
      },
    ],
    heroPrimaryCta: 'লাইভ ডেমো দেখুন',
    heroSecondaryCta: 'HB-AZIZUL দিয়ে জয়েন',
    heroTrust: [
      '৫-রোল নিরাপত্তা',
      '৪টি অফিসিয়াল PDF',
      'BDT (৳) লাখ ফরম্যাট',
      'সম্পূর্ণ আলাদা ডাটা',
    ],
    mock: {
      browserTitle: 'HomeBase · সুভাষ ভিলা · BLD-006',
      occupancyLabel: 'ভাড়া দেওয়া',
      billedLabel: 'ডিসেম্বর বিল',
      collectedLabel: 'আদায় হয়েছে',
      ledgerHeading: 'সাম্প্রতিক মাসিক হিসাব',
      rows: [
        {
          flat: 'ফ্ল্যাট ৪বি',
          id: 'INV-202612-0181',
          amount: 32680,
          status: 'বকেয়া',
          tone: 'amber',
        },
        {
          flat: 'ফ্ল্যাট ৩এ',
          id: 'MR-202612-0019',
          amount: 25400,
          status: 'পরিশোধিত',
          tone: 'emerald',
        },
        {
          flat: 'ফ্ল্যাট ২বি',
          id: 'AGR-0055',
          amount: 28000,
          status: 'সক্রিয়',
          tone: 'teal',
        },
      ],
      floatingCollectedTitle: '৮২% আদায় সম্পন্ন',
      floatingCollectedSub: 'ডিসেম্বরের ভাড়া আদায় চলমান',
      floatingReceiptTitle: 'রসিদ তৈরি হয়েছে',
      floatingReceiptSub: 'MR-202612-0019 · PDF প্রস্তুত',
      phoneHeader: 'ভাড়াটিয়া পোর্টাল',
      phoneCode: 'জয়েন কোড: HB-AZIZUL',
      phoneUnit: 'ফ্ল্যাট ৪বি · সুভাষ ভিলা',
      phoneDueLabel: 'বর্তমান বকেয়া',
      phonePayBtn: 'বিকাশ / নগদ',
      phonePdfBtn: 'রসিদ PDF',
    },
    stats: [
      { value: '5 Roles', label: 'আলাদা ড্যাশবোর্ড', desc: 'মালিক, ম্যানেজার, স্টাফ, ভাড়াটিয়া ও সুপার অ্যাডমিন' },
      { value: '4 PDFs', label: 'অফিসিয়াল ডকুমেন্ট', desc: 'ইনভয়েস, রসিদ, চুক্তিপত্র ও মুভ-আউট হিসাব' },
      { value: 'BDT (৳)', label: 'লাখ ফরম্যাট হিসাব', desc: 'বাংলাদেশের বাড়িভাড়া ও ইউটিলিটির উপযোগী' },
      { value: '100% Isolated', label: 'মাল্টি-টেন্যান্ট প্রাইভেসি', desc: 'প্রতিটি মালিকের বিল্ডিং ডাটা সম্পূর্ণ আলাদা' },
    ],
    bentoEyebrow: 'মূল সুবিধাসমূহ',
    bentoTitle: 'খাতা, রসিদ বই আর মাসের শেষে হিসাব মেলানোর ঝামেলা শেষ।',
    bentoSub: 'খালি ফ্ল্যাট ভাড়া দেওয়া থেকে শুরু করে মাসিক হিসাব ও মুভ-আউট — সবকিছুই এক জায়গায়।',
    bento: {
      billingBadge: 'MTR- · INV-',
      billingTitle: 'মাসিক ভাড়া, প্রো-রাটা ও মিটারভিত্তিক ইউটিলিটি বিল',
      billingDesc:
        'বিল তৈরির আগেই ফাঁকা মিটার রিডিং ধরে দেয়। মাসের মাঝখানে ওঠা ভাড়াটিয়ার প্রো-রাটা ভাড়া, বিদ্যুৎ ইউনিট ও অ্যাডভান্স সমন্বয় অটোমেটিক হয়।',
      meterSampleLabel: 'মিটার হিসাবের উদাহরণ',
      meterSampleMath: '১৫০ ইউনিট × ৳১০',
      meterSampleNote: 'INV-202612-0181 বিলে অটোমেটিক যুক্ত',
      fifoBadge: 'MR- · FIFO',
      fifoTitle: 'পুরনো বকেয়া আগে সমন্বয় ও নিরাপদ ভয়েড অডিট',
      fifoDesc:
        'একবারে টাকা নিলে সবচেয়ে পুরনো বকেয়া আগে পরিশোধ হয়। ভুল এন্ট্রি মুছে ফেলার বদলে কারণসহ ভয়েড করা যায় এবং ব্যালেন্স অটোমেটিক ঠিক হয়।',
      pdfBadge: '৪টি অফিসিয়াল PDF ফরম্যাট',
      pdfTitle: 'এক ক্লিকেই প্রিন্ট-উপযোগী অফিসিয়াল ডকুমেন্ট',
      pdfDesc:
        'মাসিক ইনভয়েস, মানি রসিদ (MR-), ভাড়াটিয়া চুক্তিপত্র (AGR-) এবং মুভ-আউট ফাইনাল সেটেলমেন্ট — সবই স্বাক্ষরের জায়গা ও বকেয়াসহ PDF।',
      pdfCta: 'লাইভ ডেমোতে দেখুন',
      kycBadge: 'HB-AZIZUL · QR',
      kycTitle: 'NID যাচাই ও শেয়ারযোগ্য জয়েন QR',
      kycDesc:
        'হোয়াটসঅ্যাপে নিজের জয়েন কোড বা QR পাঠান। NID কপি দেখে অনুমোদন দিলেই তবেই ভাড়াটিয়ার চুক্তি চালু হবে।',
      opsBadge: 'MNT- · EXP-',
      opsTitle: 'মেরামত টিকিট ও খরচের অটো-লিঙ্ক',
      opsDesc:
        'ভাড়াটিয়ারা সমস্যার ছবি আপলোড করে, স্টাফ মিস্ত্রি নিয়োগ দেয় এবং কাজ শেষ হলে খরচ সরাসরি বিল্ডিং খরচের খাতায় যুক্ত হয়।',
      barTitle: 'প্রতিটি ওয়ার্কস্পেসে আরও যা থাকছে:',
      barTags: [
        'নোটিশ বোর্ড (NTC-)',
        'অভিযোগ বাক্স (CMP-)',
        'জামানত খাতা',
        'অ্যাক্টিভিটি লগ (LOG-)',
        'চুক্তি মেয়াদ সতর্কতা',
      ],
      barCta: 'ওয়ার্কস্পেস দেখুন',
    },
    compareEyebrow: 'তুলনা',
    compareTitle: 'খাতার হিসাব বনাম হোমবেস',
    compareLeftTitle: 'খাতা ও এক্সেলে হিসাব রাখলে',
    compareLeftSub: 'মাসের শেষে যে ঝামেলাগুলো বারবার হয়',
    compareLeftItems: [
      'প্রতি মাসে হাতে হাতে মিটার ইউনিট ও সার্ভিস চার্জ যোগ করতে হয়',
      'কে ভাড়া দিয়েছে তা বুঝতে মেসেজ বা পুরনো রসিদ বই খুঁজতে হয়',
      'ভুলে ডাবল বিল বা অ্যাডভান্স সমন্বয়ের হিসাব এলোমেলো হয়ে যায়',
      'ভাড়াটিয়াদের নিজস্ব পোর্টাল না থাকায় বারবার ফোন আসে',
      'মেরামতের কাজের ছবি বা কোন ফ্ল্যাটে কত খরচ হয়েছে তার হিসাব থাকে না',
      'বাসা ছাড়ার সময় জামানত ফেরত ও ক্ষতির হিসাব নিয়ে মতবিরোধ হয়',
    ],
    compareRightTitle: 'হোমবেসে হিসাব রাখলে',
    compareRightSub: 'ফ্ল্যাট ওঠা থেকে ছাড়া পর্যন্ত পরিষ্কার হিসাব',
    compareRightItems: [
      'মিটার যাচাই ও এক ক্লিকেই ডুপ্লিকেটমুক্ত মাসিক ইনভয়েস তৈরি',
      'FIFO পদ্ধতিতে বকেয়া সমন্বয় ও তাৎক্ষণিক MR- রসিদ PDF ডাউনলোড',
      'সিকিউরিটি ডিপোজিট ও অ্যাডভান্স ভাড়ার আলাদা স্বচ্ছ লেজার',
      'প্রাইভেট জয়েন কোড ও QR দিয়ে ভাড়াটিয়াদের নিজস্ব মোবাইল পোর্টাল',
      'ছবিসহ ৪ ধাপের মেরামত ট্র্যাকার, মিস্ত্রি ডিরেক্টরি ও খরচের লিঙ্ক',
      'বাসা ছাড়ার সময় নিখুঁত ফাইনাল সেটেলমেন্ট PDF ও মেক-রেডি টিকিট',
    ],
    compareTrust: [
      'ভাড়াটিয়া প্রতি লুকানো চার্জ নেই',
      'BDT (৳) লাখ ফরম্যাটে হিসাব',
      'মোবাইল ও কম্পিউটারে সহজ ব্যবহার',
      'কঠোর রোল-ভিত্তিক নিরাপত্তা',
    ],
    compareCta: 'লাইভ সিস্টেম দেখুন',
    portalEyebrow: 'ভাড়াটিয়া / রেসিডেন্ট পোর্টাল',
    portalTitle: 'ঘরে বসেই দেখুন ফ্ল্যাটের বিল, রসিদ ও নোটিশ।',
    portalSub:
      'গত মাসের বিদ্যুৎ বিলের হিসাব বা হারিয়ে যাওয়া রসিদের জন্য আর বারবার ফোন করার দরকার নেই। প্রাইভেট জয়েন কোড দিয়ে ভাড়াটিয়ারা শুধু নিজের বিল্ডিংয়েই যুক্ত হতে পারবে।',
    portalBullets: [
      'জয়েন কোড (HB-AZIZUL) অথবা ৭ দিনের ইনভাইট লিঙ্কে নিরাপদ সাইনআপ',
      'বিকাশ, নগদ, কার্ড ও ব্যাংক পেমেন্ট স্যান্ডবক্স এবং তাৎক্ষণিক PDF রসিদ',
      'ছবি আপলোডসহ ৪ ধাপের মেরামত স্ট্যাটাস ও মিস্ত্রির কল বাটন',
    ],
    portalCta: 'ভাড়াটিয়া হিসেবে জয়েন করুন',
    portalOverlayBadge: 'সক্রিয় চুক্তি · AGR-0055',
    portalOverlayUnit: 'ফ্ল্যাট ৪বি · সুভাষ ভিলা',
    portalOverlayInv: 'INV-202612-0181 · ডিসেম্বর ২০২৬',
    portalOverlayStatus: 'বিকাশ / নগদে পরিশোধ',
    portalMiniReceiptTag: 'তাৎক্ষণিক PDF রসিদ',
    portalMiniReceiptTitle: 'MR-202612-0019 · পরিশোধিত',
    portalMiniReceiptSub: 'ভাড়া ও ইউটিলিটির বিস্তারিত হিসাবসহ অফিসিয়াল রসিদ',
    portalMiniRepairTag: 'মেরামতের অবস্থা',
    portalMiniRepairTitle: 'MNT-0042 · কাজ চলছে',
    portalMiniRepairSub: 'রান্নাঘরের কল মেরামত · মিস্ত্রি কবির হোসেন নিয়োজিত',
    rolesEyebrow: '৫টি রোলের কাঠামো',
    rolesTitle: 'প্রতিটি দায়িত্বের জন্য আলাদা প্যানেল।',
    rolesSub: 'প্রতিটি রোল কী করতে পারে এবং কোন সীমার বাইরে যেতে পারবে না তা দেখে নিন।',
    rolesScopeLabel: 'তারা যা পরিচালনা করে',
    rolesGuardLabel: 'নিরাপত্তা সীমা',
    roles: [
      {
        id: 'owner',
        short: 'মালিক',
        title: 'বিল্ডিং মালিক (Owner)',
        badge: 'সম্পূর্ণ নিয়ন্ত্রণ',
        summary: 'বিল্ডিং, ভাড়া আদায়, NID যাচাই, খরচের রিপোর্ট এবং স্টাফদের পারমিশন নিয়ন্ত্রণ করেন।',
        handles: [
          'বিল্ডিং, তলা, ফ্ল্যাট ও ইউটিলিটি ট্যারিফ সেটআপ (BLD-, FLR-, UNT-)',
          'ভাড়াটিয়ার NID যাচাই ও জামানত লেজারসহ চুক্তি চালু করা',
          'মাসিক বিল তৈরি, বকেয়া তদারকি, খরচ ও ৪ ধরনের PDF ডাউনলোড',
          'ওয়ার্কস্পেস জয়েন কোড / QR শেয়ার ও স্টাফ পারমিশন নির্ধারণ',
        ],
        guards: [
          'সম্পূর্ণভাবে নিজের owner_id ওয়ার্কস্পেসের মধ্যে সীমাবদ্ধ',
          'সক্রিয় লাইসেন্সের সর্বোচ্চ ইউনিট সীমা (max_units) সার্ভার থেকে যাচাইকৃত',
        ],
        ctaLabel: 'মালিক হিসেবে লগইন',
        to: '/login',
      },
      {
        id: 'manager',
        short: 'ম্যানেজার',
        title: 'প্রপার্টি ম্যানেজার',
        badge: 'নির্ধারিত পারমিশন',
        summary: 'মালিকের দেওয়া অনুমতি অনুযায়ী দৈনন্দিন ভাড়া আদায়, মিটার এন্ট্রি ও বকেয়া ফলো-আপ করেন।',
        handles: [
          'ভ্যালিডেশনসহ ব্যাচ বিদ্যুৎ/গ্যাস মিটার রিডিং এন্ট্রি',
          'মাসিক ইনভয়েস তৈরি ও FIFO ভাড়া আদায় (MR-)',
          'মুভ-ইন প্রস্তুতি ও বকেয়া ভাড়াটিয়াদের সাথে যোগাযোগ',
          'মেরামত টিকিট, মিস্ত্রি ডিরেক্টরি ও নোটিশ বোর্ড পরিচালনা',
        ],
        guards: [
          'মালিক যে মডিউলগুলোর অনুমতি দেবেন শুধু সেগুলোই খুলতে পারবেন',
          'লাইসেন্স প্যাকেজ বা ওয়ার্কস্পেস জয়েন কোড পরিবর্তন করতে পারবেন না',
        ],
        ctaLabel: 'ম্যানেজার হিসেবে লগইন',
        to: '/login',
      },
      {
        id: 'staff',
        short: 'মেরামত স্টাফ',
        title: 'মেইনটেন্যান্স স্টাফ',
        badge: 'ফিল্ড অপারেশন',
        summary: 'ফ্ল্যাটের মেরামত অনুরোধ, আপলোড করা ছবি দেখা, স্ট্যাটাস আপডেট ও নোটিশ পরিচালনা করেন।',
        handles: [
          'ভাড়াটিয়ার ছবি দেখে মেরামত টিকিট (MNT-) যাচাই করা',
          'কাজের অবস্থা Open, Assigned, In Progress ও Resolved-এ আপডেট করা',
          'প্লাম্বার, ইলেকট্রিশিয়ান ও টেকনিশিয়ানদের (MEC-) সাথে সমন্বয়',
          'অভিযোগ (CMP-) দেখা ও বিল্ডিংয়ের সাধারণ নোটিশ প্রকাশ',
        ],
        guards: [
          'ভাড়াটিয়া তালিকা, পেমেন্ট, বিল ও রিপোর্টে প্রবেশাধিকার নেই (HTTP 403)',
          'শুধুমাত্র নিজের নির্ধারিত ওয়ার্কস্পেসের কাজ দেখতে পারবেন',
        ],
        ctaLabel: 'স্টাফ হিসেবে লগইন',
        to: '/login',
      },
      {
        id: 'tenant',
        short: 'ভাড়াটিয়া',
        title: 'ভাড়াটিয়া (Resident)',
        badge: 'সেলফ-সার্ভিস',
        summary: 'মোবাইল থেকে নিজের চুক্তিপত্র, মাসিক বিল পরিশোধ, রসিদ ডাউনলোড ও মেরামত জানানোর পোর্টাল।',
        handles: [
          'জয়েন কোড (HB-AZIZUL) দিয়ে সাইনআপ ও একবার NID জমা দেওয়া',
          'বিস্তারিত বিল দেখা, পেমেন্ট স্যান্ডবক্স টেস্ট ও রসিদ PDF ডাউনলোড',
          'ভাড়ার চুক্তিপত্র PDF, জামানত ও মিটারের ইতিহাস দেখা',
          'ছবিসহ মেরামত টিকিট পাঠানো ও বিল্ডিংয়ের নোটিশ পড়া',
        ],
        guards: [
          'অন্য কোনো ভাড়াটিয়ার চুক্তি, বিল বা PDF দেখতে পারবেন না (HTTP 403)',
          'যাচাইয়ের পর অনুমোদিত NID পরিবর্তন করতে পারবেন না',
        ],
        ctaLabel: 'HB-AZIZUL দিয়ে জয়েন',
        to: '/register?join=HB-AZIZUL',
      },
      {
        id: 'superadmin',
        short: 'সুপার অ্যাডমিন',
        title: 'প্ল্যাটফর্ম সুপার অ্যাডমিন',
        badge: 'SaaS নিয়ন্ত্রণ',
        summary: 'নতুন মালিকের ওয়ার্কস্পেস চালু, রিনিউয়াল TrxID যাচাই ও ইউনিট লিমিট তদারকি করেন।',
        handles: [
          'অটো-জেনারেটেড জয়েন কোডসহ নতুন বিল্ডিং মালিক যুক্ত করা',
          'বিকাশ / নগদ রিনিউয়াল TrxID যাচাই ও মেয়াদ বাড়ানো',
          'max_units সীমা সমন্বয় ও সক্রিয় ইউনিট সংখ্যা পর্যবেক্ষণ',
          'মেয়াদোত্তীর্ণ ওয়ার্কস্পেস নিরাপদে স্থগিত বা পুনরায় চালু করা',
        ],
        guards: [
          'মালিকদের লগইন থেকে আলাদা /super-admin/login রুট',
          'প্ল্যাটফর্ম পরিচালনার জন্যই নির্ধারিত',
        ],
        ctaLabel: 'সুপার অ্যাডমিন লগইন',
        to: '/super-admin/login',
      },
    ],
    pricingEyebrow: 'প্যাকেজ · বাংলাদেশ',
    pricingTitle: 'স্বচ্ছ সেটআপ ও রক্ষণাবেক্ষণ প্যাকেজ',
    pricingSub:
      'ভাড়াটিয়া প্রতি কোনো লুকানো চার্জ নেই। বিকাশ, নগদ অথবা ব্যাংক ট্রান্সফারের মাধ্যমে সহজেই রিনিউ করুন।',
    halfYearlyLabel: 'ষাণ্মাসিক (৬ মাস)',
    yearlyLabel: 'বাৎসরিক (১২ মাস · সাশ্রয়)',
    popularBadge: 'সবচেয়ে জনপ্রিয়',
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
        desc: 'খাতা ও এক্সেল থেকে ডিজিটাল সিস্টেমে আসতে চাওয়া একক বিল্ডিং মালিকদের জন্য।',
        featured: false,
        items: [
          '২টি বিল্ডিং ও ২০টি ইউনিট পর্যন্ত ভাড়া ও খালি ফ্ল্যাটের হিসাব',
          'মিটারভিত্তিক বিল ও FIFO ভাড়া আদায়',
          'NID যাচাই ও জয়েন কোড + QR সহ ভাড়াটিয়া পোর্টাল',
          '৪ ধরনের অফিসিয়াল Executive Teal PDF',
          'বিকাশ, নগদ ও ব্যাংকে সহজ রিনিউয়াল',
        ],
      },
      {
        id: 'growth',
        name: 'Growth',
        units: '৫০ ইউনিট পর্যন্ত',
        setupAmount: 18000,
        halfYearlyAmount: 10000,
        yearlyAmount: 18000,
        desc: 'ম্যানেজার ও স্টাফসহ একাধিক বিল্ডিং পরিচালনার জন্য সেরা প্যাকেজ।',
        featured: true,
        items: [
          '১০টি বিল্ডিং ও ৫০টি ইউনিট — লুকানো চার্জ ছাড়াই',
          'ম্যানেজার ও স্টাফের জন্য আলাদা RBAC পারমিশন',
          'মিস্ত্রি ডিরেক্টরি ও খরচের অটো-লিঙ্ক',
          'শুধুমাত্র মালিকের জন্য ডিলিট অডিট লগ ও চুক্তি সতর্কতা',
          'ওয়ার্কস্পেস ব্র্যান্ডিং ও কাস্টম জয়েন কোড',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        units: '১০০+ ইউনিট',
        setupAmount: null,
        halfYearlyAmount: null,
        yearlyAmount: null,
        desc: 'বড় আবাসিক পোর্টফোলিওর জন্য কাস্টম ক্যাপাসিটি।',
        featured: false,
        items: [
          'আনলিমিটেড বিল্ডিং ও বড় সংখ্যক ইউনিট',
          'পূর্ণাঙ্গ RBAC টিম ডেলিগেশন ও রেন্ট রোল',
          'অফিসিয়াল PDF (ইনভয়েস, রসিদ, চুক্তি ও সেটেলমেন্ট)',
          'ডিলিট ও ভয়েড স্ন্যাপশট অডিট লগ',
          'ডেডিকেটেড অনবোর্ডিং ও ইমেইল কনফিগারেশন',
        ],
      },
    ],
    demoStripTitle: 'লাইভ ডেমোতে ৫টি রোলই পরীক্ষা করে দেখুন',
    demoStripPrefix: 'প্রস্তুত ডেমো ওয়ার্কস্পেসে লগইন করুন। ভাড়াটিয়া সাইনআপের জন্য জয়েন কোড',
    demoStripSuffix: 'ব্যবহার করুন।',
    demoOpenBtn: 'ডেমো লগইন খুলুন',
    demoSuperBtn: 'সুপার অ্যাডমিন',
    finalCtaTitle: 'এক দিনেই আপনার বিল্ডিংয়ে হোমবেস চালু করুন।',
    finalCtaSub:
      'এখনই লাইভ ডেমো ঘুরে দেখুন অথবা আপনার বিল্ডিংয়ের জন্য ঢাকার অনবোর্ডিং টিমের সাথে কথা বলুন।',
    finalCtaPrimary: 'লাইভ ডেমো দেখুন',
    finalCtaSecondary: 'অনবোর্ডিং অনুরোধ',
    footerBio:
      'বাংলাদেশের আবাসিক বিল্ডিংয়ের জন্য ভাড়া আদায়, মিটারভিত্তিক বিল ও NID-যাচাইকৃত ভাড়াটিয়া পোর্টাল।',
    footerCols: {
      links: 'দ্রুত লিঙ্ক',
      portals: 'পোর্টালসমূহ',
      contact: 'যোগাযোগ',
    },
    footerPortalLinks: {
      owner: 'মালিক ও ম্যানেজার লগইন',
      resident: 'ভাড়াটিয়া জয়েন (HB-AZIZUL)',
      superAdmin: 'সুপার অ্যাডমিন কন্ট্রোল',
    },
    footerLocation: 'ঢাকা, বাংলাদেশ',
    footerCopyright: '© ২০২৬ HomeBase · আবাসিক বিল্ডিং ম্যানেজমেন্ট, ঢাকা। সর্বস্বত্ব সংরক্ষিত।',
    modal: {
      titlePrefix: '',
      titleSuffix: 'প্যাকেজ সেটআপ অনুরোধ',
      desc: 'ঢাকা অনবোর্ডিং টিমের সাথে কথা বলতে তথ্য দিন অথবা সরাসরি লাইভ ডেমো দেখুন।',
      recordedTitle: 'অনুরোধ সারাংশ তৈরি',
      recordedPrefix: 'ধন্যবাদ,',
      recordedMid: '।',
      recordedSuffix: 'প্যাকেজের জন্য আপনার সারাংশ তৈরি — কপি করুন অথবা সরাসরি ইমেইল ড্রাফট খুলুন।',
      contactLine: 'onboarding@homebase.com.bd · লাইভ ডেমো কোড: HB-AZIZUL',
      close: 'বন্ধ করুন',
      openDemo: 'লাইভ ডেমো খুলুন',
      nameLabel: 'পুরো নাম',
      namePlaceholder: 'মো. রফিকুল ইসলাম',
      phoneLabel: 'ফোন / হোয়াটসঅ্যাপ',
      phonePlaceholder: '017XXXXXXXX',
      unitsLabel: 'বিল্ডিং ও আনুমানিক ফ্ল্যাট সংখ্যা',
      unitsPlaceholder: 'উত্তরায় ২টি বিল্ডিং, ২৪টি ফ্ল্যাট',
      note: 'সাবমিট করলে কপিযোগ্য সারাংশ ও প্রি-ফিল্ড ইমেইল ড্রাফট তৈরি হবে।',
      cancel: 'বাতিল',
      submit: 'অনুরোধ তৈরি করুন',
    },
  },
};

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [lang, setLang] = useState('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [activeRoleId, setActiveRoleId] = useState('owner');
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
        // Keep instant static fallback if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const t = COPY[lang];
  const slide = t.heroSlides[heroSlide] || t.heroSlides[0];
  const activeRole = t.roles.find((r) => r.id === activeRoleId) || t.roles[0];
  const workspaceRoute = getDefaultRouteForUser(user);

  const displayedTiers =
    livePlans.length > 0
      ? livePlans.map((lp) => {
          const localMatch = t.tiers.find((lt) => lt.id === lp.slug);
          return {
            id: lp.slug,
            name: lp.name || localMatch?.name || lp.slug,
            units: lp.badge_text || localMatch?.units || (lp.max_units ? `Up to ${lp.max_units} units` : '100+ units'),
            setupAmount: lp.is_custom ? null : Number(lp.setup_fee || 0),
            halfYearlyAmount: lp.is_custom ? null : Number(lp.half_yearly_fee || 0),
            yearlyAmount: lp.is_custom ? null : Number(lp.yearly_fee || 0),
            desc: lang === 'bn' && localMatch ? localMatch.desc : lp.tagline || localMatch?.desc || '',
            featured: Boolean(lp.is_popular),
            items:
              lang === 'bn' && localMatch
                ? localMatch.items
                : Array.isArray(lp.features) && lp.features.length > 0
                ? lp.features
                : localMatch?.items || [],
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
    <div className="min-h-screen flex flex-col bg-[#F7FAFC] text-[#0F172A] overflow-x-clip">
      {/* 0. Top Announcement Strip */}
      <div className="bg-[#147A6E] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center gap-2.5 text-[12px] sm:text-[12.5px] flex-wrap text-center">
          <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#0F5E55]">
            {t.promoBadge}
          </span>
          <span className="font-medium text-white">{t.promoText}</span>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 decoration-[#17CF97] hover:text-[#E2F1F0]"
          >
            {t.promoCta} <ArrowRight className="h-3.5 w-3.5 text-[#17CF97]" />
          </Link>
        </div>
      </div>

      {/* 1. Sticky White Navbar */}
      <header className="sticky top-0 z-40 h-[68px] bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="text-[16px] font-bold text-[#0F172A] leading-tight tracking-tight">
                HomeBase
              </div>
              <div className="text-[10.5px] font-medium text-[#475569] leading-tight hidden sm:block">
                {t.brandSubtitle}
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium text-[#334155]">
            {t.nav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="hover:text-[#147A6E] transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Segmented EN / বাং Language Switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F4F7FA] p-0.5 text-[11.5px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === 'en'
                    ? 'bg-[#147A6E] text-white shadow-sm'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === 'bn'
                    ? 'bg-[#147A6E] text-white shadow-sm'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                বাং
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2.5">
              {isAuthenticated && user ? (
                <Link
                  to={workspaceRoute}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors shadow-sm whitespace-nowrap"
                >
                  {t.openWorkspace} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register?join=HB-AZIZUL"
                    className="inline-flex items-center h-9 px-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F7FAFC] text-[#1E293B] text-[13px] font-semibold transition-colors whitespace-nowrap"
                  >
                    {t.residentJoin}
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors shadow-sm whitespace-nowrap"
                  >
                    {t.signIn}
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden h-9 w-9 rounded-xl border border-[#CBD5E1] bg-white flex items-center justify-center text-[#0F172A]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1">
              {t.nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[#334155] hover:bg-[#F4F7FA] hover:text-[#147A6E]"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2">
              {isAuthenticated && user ? (
                <Link
                  to={workspaceRoute}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#147A6E] text-white text-sm font-semibold"
                >
                  {t.openWorkspace} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-xl bg-[#147A6E] text-white text-sm font-semibold"
                  >
                    {t.signIn}
                  </Link>
                  <Link
                    to="/register?join=HB-AZIZUL"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-xl border border-[#CBD5E1] text-[#0F172A] text-sm font-semibold"
                  >
                    {t.residentJoin}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Full-Bleed Split Hero with Layered HomeBase Mockups */}
      <section
        id="home"
        className="relative bg-gradient-to-br from-[#0B1F1F] via-[#122D2D] to-[#17403C] text-white overflow-hidden scroll-mt-16"
      >
        <img
          src={HERO_IMAGE}
          alt="Modern residential apartment building"
          loading="eager"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1F1F]/95 via-[#122D2D]/88 to-[#122D2D]/72"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#122D2D]/80 border border-[#17CF97]/40 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#E2F1F0]">
                <span className="h-2 w-2 rounded-full bg-[#17CF97] shrink-0" />
                {t.heroEyebrow}
              </span>

              <h1 className="text-[32px] sm:text-[44px] xl:text-[50px] font-extrabold leading-[1.1] tracking-[-0.025em]">
                <span className="block text-white">{slide.line1}</span>
                <span className="block text-[#17CF97] mt-1">{slide.line2}</span>
              </h1>

              <p className="text-[15px] sm:text-[16.5px] text-[#E2F1F0] leading-relaxed max-w-xl">
                {slide.sub}
              </p>

              {/* Interactive Slide Indicator */}
              <div className="flex flex-wrap items-center gap-2 pt-1" role="tablist" aria-label="Hero highlights">
                {t.heroSlides.map((s, idx) => (
                  <button
                    key={s.tab}
                    type="button"
                    role="tab"
                    aria-selected={heroSlide === idx}
                    onClick={() => setHeroSlide(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all border ${
                      heroSlide === idx
                        ? 'bg-[#17CF97] text-[#0B1F1F] border-[#17CF97]'
                        : 'bg-[#0E2424]/70 text-[#D1E5E4] border-[#2A5353] hover:border-[#17CF97]/60'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        heroSlide === idx ? 'bg-[#0B1F1F]' : 'bg-[#A9C9C7]'
                      }`}
                    />
                    {s.tab}
                  </button>
                ))}
              </div>

              {/* Dual CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#E6F4F2] text-[#0F172A] text-[14px] font-bold transition-colors shadow-lg"
                >
                  {t.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4 text-[#147A6E]" />
                </Link>
                <Link
                  to="/register?join=HB-AZIZUL"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#0E2424]/75 hover:bg-[#17403C] border border-[#3B6B6B] text-white text-[14px] font-semibold transition-colors"
                >
                  <KeyRound className="h-4 w-4 text-[#17CF97]" />
                  {t.heroSecondaryCta}
                </Link>
              </div>

              {/* 4 Trust Indicators */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-5 gap-y-2 pt-3 text-[12.5px] font-medium text-[#E2F1F0]">
                {t.heroTrust.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#17CF97] shrink-0" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Layered Product Showcase */}
            <div className="lg:col-span-6 relative pb-4 sm:pb-10">
              {/* Top-right floating metric chip inside bounds */}
              <div className="hidden sm:flex items-center gap-2.5 bg-white text-[#0F172A] rounded-xl px-3.5 py-2 shadow-xl border border-[#E2E8F0] mb-3 ml-auto w-fit">
                <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[12.5px] font-bold leading-tight tabular-nums">
                    {t.mock.floatingCollectedTitle}
                  </div>
                  <div className="text-[11px] text-[#475569] leading-tight">
                    {t.mock.floatingCollectedSub}
                  </div>
                </div>
              </div>

              {/* Main Desktop Browser Frame */}
              <div className="bg-white rounded-2xl border border-[#D1E5E4]/40 shadow-[0_24px_50px_-16px_rgba(7,21,21,0.55)] overflow-hidden text-[#0F172A] sm:mr-14">
                <div className="bg-[#122D2D] px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#17CF97]" />
                  </div>
                  <div className="text-[11px] font-mono text-[#E2F1F0] truncate">
                    {t.mock.browserTitle}
                  </div>
                  <span className="inline-flex items-center rounded bg-[#147A6E] px-2 py-0.5 text-[10px] font-semibold text-white shrink-0">
                    LIVE
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* 3 KPI Chips */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-2.5 sm:p-3">
                      <div className="text-[10.5px] font-semibold text-[#475569] truncate">
                        {t.mock.occupancyLabel}
                      </div>
                      <div className="text-[16px] sm:text-[19px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                        80%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-2.5 sm:p-3">
                      <div className="text-[10.5px] font-semibold text-[#475569] truncate">
                        {t.mock.billedLabel}
                      </div>
                      <div className="text-[15px] sm:text-[18px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                        {formatMoney(543722)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 sm:p-3">
                      <div className="text-[10.5px] font-semibold text-emerald-800 truncate">
                        {t.mock.collectedLabel}
                      </div>
                      <div className="text-[16px] sm:text-[19px] font-bold text-emerald-800 tabular-nums mt-0.5">
                        82%
                      </div>
                    </div>
                  </div>

                  {/* Ledger Rows */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#334155]">
                      {t.mock.ledgerHeading}
                    </div>
                    <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] overflow-hidden">
                      {t.mock.rows.map((row) => (
                        <div
                          key={row.id}
                          className="px-3 py-2.5 bg-white flex items-center justify-between gap-2 text-[12px]"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F172A] truncate">{row.flat}</div>
                            <div className="font-mono text-[10.5px] text-[#475569] truncate">
                              {row.id}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-[#0F172A] tabular-nums">
                              {formatMoney(row.amount)}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                row.tone === 'amber'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : row.tone === 'emerald'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-teal-50 text-teal-800 border border-teal-200'
                              }`}
                            >
                              {row.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom receipt confirmation inside desktop frame */}
                  <div className="flex items-center gap-2.5 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] px-3 py-2">
                    <Receipt className="h-4 w-4 text-emerald-700 shrink-0" />
                    <div className="text-[11.5px] text-[#1E293B] truncate">
                      <span className="font-bold">{t.mock.floatingReceiptTitle}:</span>{' '}
                      <span className="font-mono text-[#334155]">{t.mock.floatingReceiptSub}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Resident Portal Phone Mockup (kept cleanly inside bounds) */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:bottom-0 sm:right-0 sm:w-[218px] bg-[#0E2424] rounded-2xl border-2 border-[#2A5353] shadow-2xl p-3.5 text-white">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#244A4A]">
                  <span className="text-[11px] font-bold text-white">{t.mock.phoneHeader}</span>
                  <HomeBaseIcon className="h-4 w-4 shrink-0" />
                </div>
                <div className="mt-2.5 space-y-2.5">
                  <div className="rounded-lg bg-[#147A6E] px-2.5 py-1 text-[10.5px] font-mono font-bold text-white text-center">
                    {t.mock.phoneCode}
                  </div>
                  <div>
                    <div className="text-[11px] text-[#D1E5E4]">{t.mock.phoneUnit}</div>
                    <div className="text-[10.5px] font-mono text-[#A9C9C7]">INV-202612-0181</div>
                  </div>
                  <div className="rounded-xl bg-[#163636] border border-[#2A5353] p-2.5">
                    <div className="text-[10.5px] text-[#D1E5E4]">{t.mock.phoneDueLabel}</div>
                    <div className="text-[18px] font-bold text-[#17CF97] tabular-nums">
                      {formatMoney(32680)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold text-center">
                    <div className="rounded-lg bg-white text-[#0F172A] py-1.5 px-1">
                      {t.mock.phonePayBtn}
                    </div>
                    <div className="rounded-lg bg-[#147A6E] text-white py-1.5 px-1">
                      {t.mock.phonePdfBtn}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 4-Column Key Stats Strip */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#E2E8F0]">
            {t.stats.map((stat) => (
              <div key={stat.value} className="py-6 px-3 sm:px-6 text-center">
                <div className="text-[24px] sm:text-[28px] font-extrabold text-[#147A6E] tabular-nums tracking-tight">
                  {stat.value}
                </div>
                <div className="text-[13px] font-bold text-[#0F172A] mt-0.5">{stat.label}</div>
                <div className="text-[11.5px] text-[#475569] mt-1 leading-snug">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Feature Bento Grid */}
      <section id="features" className="bg-[#F7FAFC] py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#147A6E]">
              {t.bentoEyebrow}
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold text-[#0F172A] tracking-tight leading-tight">
              {t.bentoTitle}
            </h2>
            <p className="text-[15px] text-[#475569] leading-relaxed">{t.bentoSub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Wide Dark Teal Hero Card */}
            <div className="lg:col-span-7 rounded-2xl bg-[#122D2D] text-white p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-md">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C4242] border border-[#2D5D5D] px-3 py-1 text-[11px] font-mono font-semibold text-[#17CF97]">
                  <Gauge className="h-3.5 w-3.5" />
                  {t.bento.billingBadge}
                </span>
                <h3 className="text-[22px] sm:text-[26px] font-bold leading-snug text-white">
                  {t.bento.billingTitle}
                </h3>
                <p className="text-[14px] text-[#D1E5E4] leading-relaxed max-w-xl">
                  {t.bento.billingDesc}
                </p>
              </div>
              <div className="rounded-xl bg-[#0E2424] border border-[#244D4D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A9C9C7]">
                    {t.bento.meterSampleLabel}
                  </div>
                  <div className="text-[15px] font-bold text-white mt-0.5 tabular-nums">
                    {t.bento.meterSampleMath} ={' '}
                    <span className="text-[#17CF97]">{formatMoney(1500)}</span>
                  </div>
                </div>
                <span className="inline-flex items-center rounded-lg bg-[#147A6E] px-3 py-1.5 text-[11.5px] font-mono font-semibold text-white w-fit">
                  {t.bento.meterSampleNote}
                </span>
              </div>
            </div>

            {/* White FIFO Card */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <CreditCard className="h-5 w-5" />
                </div>
                <span className="inline-block font-mono text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  {t.bento.fifoBadge}
                </span>
                <h3 className="text-[20px] font-bold text-[#0F172A] leading-snug">
                  {t.bento.fifoTitle}
                </h3>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">{t.bento.fifoDesc}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11.5px] font-semibold">
                <span className="rounded-lg bg-[#F4F7FA] border border-[#E2E8F0] px-2.5 py-1 text-[#1E293B]">
                  bKash / Nagad
                </span>
                <span className="rounded-lg bg-[#F4F7FA] border border-[#E2E8F0] px-2.5 py-1 text-[#1E293B]">
                  Bank / Cash
                </span>
                <span className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-rose-800">
                  Non-Destructive Void
                </span>
              </div>
            </div>

            {/* Solid Primary Teal PDF Card */}
            <div className="lg:col-span-5 rounded-2xl bg-[#147A6E] text-white p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-md">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F5E55] px-3 py-1 text-[11px] font-bold tracking-wider text-white">
                  <FileText className="h-3.5 w-3.5 text-[#17CF97]" />
                  {t.bento.pdfBadge}
                </span>
                <h3 className="text-[21px] font-bold leading-snug text-white">
                  {t.bento.pdfTitle}
                </h3>
                <p className="text-[13.5px] text-[#E2F1F0] leading-relaxed">{t.bento.pdfDesc}</p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white hover:bg-[#E6F4F2] text-[#0F5E55] text-[13px] font-bold w-fit transition-colors"
              >
                {t.bento.pdfCta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* White KYC & QR Card */}
            <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E2E8F0] p-6 flex flex-col justify-between gap-4 shadow-sm">
              <div className="space-y-2.5">
                <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                  <QrCode className="h-5 w-5" />
                </div>
                <span className="inline-block font-mono text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-md border border-teal-200">
                  {t.bento.kycBadge}
                </span>
                <h3 className="text-[18px] font-bold text-[#0F172A] leading-snug">
                  {t.bento.kycTitle}
                </h3>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">{t.bento.kycDesc}</p>
              </div>
            </div>

            {/* White Maintenance Card */}
            <div className="lg:col-span-3 rounded-2xl bg-white border border-[#E2E8F0] p-6 flex flex-col justify-between gap-4 shadow-sm">
              <div className="space-y-2.5">
                <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Wrench className="h-5 w-5" />
                </div>
                <span className="inline-block font-mono text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
                  {t.bento.opsBadge}
                </span>
                <h3 className="text-[18px] font-bold text-[#0F172A] leading-snug">
                  {t.bento.opsTitle}
                </h3>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">{t.bento.opsDesc}</p>
              </div>
            </div>

            {/* Full-Width Compact Capabilities Strip */}
            <div className="lg:col-span-12 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-2">
                <div className="text-[13px] font-bold text-[#0F172A]">{t.bento.barTitle}</div>
                <div className="flex flex-wrap gap-2">
                  {t.bento.barTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FA] border border-[#E2E8F0] px-3 py-1 text-[12px] font-semibold text-[#1E293B]"
                    >
                      <Check className="h-3.5 w-3.5 text-[#147A6E]" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold shrink-0 transition-colors"
              >
                {t.bento.barCta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Before vs. After Comparison */}
      <section id="compare" className="bg-white border-y border-[#E2E8F0] py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#147A6E]">
              {t.compareEyebrow}
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold text-[#0F172A] tracking-tight">
              {t.compareTitle}
            </h2>
          </div>

          <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Centered Arrow Connector (Desktop) */}
            <div
              aria-hidden="true"
              className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-white border-2 border-[#147A6E] text-[#147A6E] items-center justify-center shadow-lg"
            >
              <ArrowRight className="h-5 w-5" />
            </div>

            {/* Left: Paper Registers & Excel */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-6 sm:p-8 space-y-5">
              <div>
                <h3 className="text-[21px] font-bold text-[#0F172A]">{t.compareLeftTitle}</h3>
                <p className="text-[13.5px] text-[#475569] mt-1">{t.compareLeftSub}</p>
              </div>
              <ul className="space-y-3.5 text-[14px] text-[#1E293B]">
                {t.compareLeftItems.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="h-6 w-6 rounded-full bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="h-3.5 w-3.5" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: HomeBase Ledger */}
            <div className="rounded-2xl bg-[#147A6E] text-white p-6 sm:p-8 space-y-5 shadow-xl">
              <div>
                <h3 className="text-[21px] font-bold text-white">{t.compareRightTitle}</h3>
                <p className="text-[13.5px] text-[#E2F1F0] mt-1">{t.compareRightSub}</p>
              </div>
              <ul className="space-y-3.5 text-[14px] text-white">
                {t.compareRightItems.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="h-6 w-6 rounded-full bg-[#17CF97] text-[#0B1F1F] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                    </span>
                    <span className="leading-snug font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center gap-5 pt-2">
            <div className="flex flex-wrap justify-center gap-2.5">
              {t.compareTrust.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FA] border border-[#E2E8F0] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#1E293B]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#147A6E]" />
                  {chip}
                </span>
              ))}
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors shadow-sm"
            >
              {t.compareCta} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Dark Resident Portal Spotlight Band */}
      <section id="portal" className="bg-[#122D2D] text-white py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C4242] border border-[#2D5D5D] px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#17CF97]">
              <Smartphone className="h-3.5 w-3.5" />
              {t.portalEyebrow}
            </span>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold leading-tight text-white">
              {t.portalTitle}
            </h2>
            <p className="text-[14.5px] text-[#D1E5E4] leading-relaxed">{t.portalSub}</p>
            <ul className="space-y-3 text-[13.5px] text-[#E2F1F0]">
              {t.portalBullets.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#17CF97] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                to="/register?join=HB-AZIZUL"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#E6F4F2] text-[#0F172A] text-[14px] font-bold transition-colors"
              >
                {t.portalCta} <ArrowRight className="h-4 w-4 text-[#147A6E]" />
              </Link>
            </div>
          </div>

          {/* Right Collage */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            {/* Photo Card with Overlaid Bill */}
            <div className="sm:col-span-7 relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0E2424] to-[#17403C] border border-[#2A5353] min-h-[320px] flex items-end">
              <img
                src={INTERIOR_IMAGE}
                alt="Bright modern apartment interior"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B1F1F]/95 via-[#0B1F1F]/45 to-transparent"
              />
              <div className="relative w-full p-4 sm:p-5">
                <div className="rounded-xl bg-white text-[#0F172A] p-4 shadow-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-mono font-bold text-teal-800">
                      {t.portalOverlayBadge}
                    </span>
                    <span className="text-[11px] font-semibold text-[#475569]">
                      {t.portalOverlayUnit}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-2 pt-1">
                    <div>
                      <div className="text-[11px] font-mono text-[#475569]">
                        {t.portalOverlayInv}
                      </div>
                      <div className="text-[22px] font-extrabold text-[#0F172A] tabular-nums">
                        {formatMoney(32680)}
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#147A6E] text-white px-3 py-1.5 text-[11px] font-bold">
                      {t.portalOverlayStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stacked Mini Cards */}
            <div className="sm:col-span-5 flex flex-col gap-4">
              <div className="flex-1 rounded-2xl bg-white text-[#0F172A] p-5 border border-[#E2E8F0] shadow-lg flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Receipt className="h-5 w-5" />
                  </div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">
                    {t.portalMiniReceiptTag}
                  </div>
                  <div className="text-[16px] font-bold text-[#0F172A]">
                    {t.portalMiniReceiptTitle}
                  </div>
                  <p className="text-[12.5px] text-[#475569] leading-snug">
                    {t.portalMiniReceiptSub}
                  </p>
                </div>
                <div className="text-[12px] font-bold text-[#147A6E] tabular-nums">
                  {formatMoney(25400)} · bKash
                </div>
              </div>

              <div className="flex-1 rounded-2xl bg-[#163636] text-white p-5 border border-[#2A5353] flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-[#1F4A4A] text-[#17CF97] flex items-center justify-center">
                    <Wrench className="h-5 w-5" />
                  </div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#17CF97]">
                    {t.portalMiniRepairTag}
                  </div>
                  <div className="text-[16px] font-bold text-white">
                    {t.portalMiniRepairTitle}
                  </div>
                  <p className="text-[12.5px] text-[#D1E5E4] leading-snug">
                    {t.portalMiniRepairSub}
                  </p>
                </div>
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  <span className="h-1.5 rounded-full bg-[#17CF97]" />
                  <span className="h-1.5 rounded-full bg-[#17CF97]" />
                  <span className="h-1.5 rounded-full bg-[#17CF97]" />
                  <span className="h-1.5 rounded-full bg-[#2A5353]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Interactive 5-Role Workspace Showcase */}
      <section id="roles" className="bg-[#F7FAFC] py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#147A6E]">
              {t.rolesEyebrow}
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold text-[#0F172A] tracking-tight">
              {t.rolesTitle}
            </h2>
            <p className="text-[14.5px] text-[#475569]">{t.rolesSub}</p>
          </div>

          {/* 5-Role Selector Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {t.roles.map((r) => {
              const isActive = r.id === activeRole.id;
              const Icon =
                r.id === 'owner'
                  ? Building2
                  : r.id === 'manager'
                  ? ClipboardList
                  : r.id === 'staff'
                  ? Wrench
                  : r.id === 'tenant'
                  ? Home
                  : ShieldCheck;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoleId(r.id)}
                  className={`text-left rounded-2xl p-4 border transition-all ${
                    isActive
                      ? 'bg-[#122D2D] text-white border-[#122D2D] shadow-md'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#147A6E]/50'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center mb-2.5 ${
                      isActive
                        ? 'bg-[#147A6E] text-[#17CF97]'
                        : 'bg-[#F4F7FA] text-[#147A6E]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="text-[13.5px] font-bold leading-tight">{r.short}</div>
                  <div
                    className={`text-[11px] font-medium mt-1 ${
                      isActive ? 'text-[#D1E5E4]' : 'text-[#475569]'
                    }`}
                  >
                    {r.badge}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Role Detail Panel */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-[22px] font-bold text-[#0F172A]">{activeRole.title}</h3>
                  <span className="inline-flex items-center rounded-full bg-teal-50 border border-teal-200 px-3 py-0.5 text-[11.5px] font-bold text-teal-800">
                    {activeRole.badge}
                  </span>
                </div>
                <p className="text-[14px] text-[#475569]">{activeRole.summary}</p>
              </div>
              <Link
                to={activeRole.to}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold shrink-0 transition-colors"
              >
                {activeRole.ctaLabel} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-3">
                <div className="text-[12px] font-bold uppercase tracking-wider text-[#334155] flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#147A6E]" />
                  {t.rolesScopeLabel}
                </div>
                <ul className="space-y-2.5 text-[13.5px] text-[#1E293B]">
                  {activeRole.handles.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="md:col-span-5 space-y-3 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-5">
                <div className="text-[12px] font-bold uppercase tracking-wider text-[#334155] flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-amber-700" />
                  {t.rolesGuardLabel}
                </div>
                <ul className="space-y-2.5 text-[13px] text-[#1E293B]">
                  {activeRole.guards.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Bangladesh Setup + Maintenance Pricing */}
      <section id="pricing" className="bg-white border-t border-[#E2E8F0] py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#147A6E]">
              {t.pricingEyebrow}
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold text-[#0F172A] tracking-tight">
              {t.pricingTitle}
            </h2>
            <p className="text-[14.5px] text-[#475569]">{t.pricingSub}</p>
            <div className="pt-2 inline-flex rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-1">
              <button
                type="button"
                onClick={() => setBillingCycle('half_yearly')}
                className={`px-4 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                  billingCycle === 'half_yearly'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {t.halfYearlyLabel}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-[#147A6E] text-white shadow-sm'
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
                  className={`rounded-2xl bg-white p-6 flex flex-col justify-between transition-shadow ${
                    tier.featured
                      ? 'border-2 border-[#147A6E] shadow-[0_14px_34px_-10px_rgba(20,122,110,0.22)] relative'
                      : 'border border-[#E2E8F0] shadow-sm'
                  }`}
                >
                  {tier.featured && (
                    <span className="absolute -top-3 right-6 rounded-full bg-[#147A6E] text-white text-[11px] font-bold px-3 py-0.5 shadow-sm">
                      {t.popularBadge}
                    </span>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[19px] font-bold text-[#0F172A]">{tier.name}</h3>
                      <span className="rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-bold px-2.5 py-0.5">
                        {tier.units}
                      </span>
                    </div>
                    <p className="mt-2 text-[13.5px] text-[#475569] leading-relaxed">{tier.desc}</p>

                    <div className="my-5 p-4 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-[#334155]">
                          {t.setupLabel}
                        </span>
                        <span className="text-[20px] font-extrabold text-[#0F172A] tabular-nums">
                          {tier.setupAmount === null ? t.customLabel : formatMoney(tier.setupAmount)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-[#334155]">
                          {t.maintLabel}
                        </span>
                        <span className="text-[16px] font-bold text-[#147A6E] tabular-nums">
                          {rate}
                          {suffix && (
                            <span className="text-[12px] font-medium text-[#475569]">{suffix}</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-[13px] text-[#1E293B]">
                      {tier.items.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupModal(tier.name, tier.id)}
                    className={`mt-7 w-full h-10 rounded-xl text-[13.5px] font-semibold transition-colors ${
                      tier.featured
                        ? 'bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                        : 'border border-[#CBD5E1] bg-white hover:bg-[#F4F7FA] text-[#147A6E]'
                    }`}
                  >
                    {t.requestSetupBtn}
                  </button>
                </div>
              );
            })}
          </div>

          {/* 9A. Live Demo Quick-Access Strip */}
          <div
            id="live-demo"
            className="rounded-2xl bg-[#F4F7FA] border border-[#E2E8F0] p-6 sm:p-7 space-y-5 scroll-mt-24"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-[19px] font-bold text-[#0F172A]">{t.demoStripTitle}</h3>
                <p className="text-[13.5px] text-[#475569] mt-1">
                  {t.demoStripPrefix}{' '}
                  <code className="font-mono font-bold text-teal-800 bg-white px-2 py-0.5 rounded border border-[#CBD5E1]">
                    HB-AZIZUL
                  </code>{' '}
                  {t.demoStripSuffix}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13px] font-semibold transition-colors"
                >
                  {t.demoOpenBtn} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/super-admin/login"
                  className="inline-flex items-center h-10 px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#1E293B] text-[13px] font-semibold transition-colors"
                >
                  {t.demoSuperBtn}
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {t.roles.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-xl border border-[#E2E8F0] p-3.5 shadow-sm"
                >
                  <div className="text-[13px] font-bold text-[#0F172A]">{r.short}</div>
                  <div className="text-[11.5px] text-[#475569] mt-0.5 leading-snug">{r.badge}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 9B. Final Full-Width Dark-Teal CTA Band */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0E2424] via-[#122D2D] to-[#147A6E] p-8 sm:p-12 text-white shadow-lg">
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#17CF97]">
                  <CalendarClock className="h-4 w-4" />
                  HomeBase · Dhaka
                </div>
                <h3 className="text-[26px] sm:text-[32px] font-extrabold leading-tight text-white">
                  {t.finalCtaTitle}
                </h3>
                <p className="text-[14.5px] text-[#E2F1F0] leading-relaxed">{t.finalCtaSub}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-[#E6F4F2] text-[#0F172A] text-[14px] font-bold transition-colors"
                >
                  {t.finalCtaPrimary} <ArrowRight className="h-4 w-4 text-[#147A6E]" />
                </Link>
                <button
                  type="button"
                  onClick={() => openSetupModal('Growth')}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#0E2424]/80 hover:bg-[#0B1F1F] border border-[#2D5D5D] text-white text-[14px] font-semibold transition-colors"
                >
                  <Bell className="h-4 w-4 text-[#17CF97]" />
                  {t.finalCtaSecondary}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. 4-Column Executive Dark-Teal Footer */}
      <footer className="mt-auto bg-[#0E2424] text-[#D1E5E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon className="h-7 w-7 shrink-0" />
              <span className="text-[16px] font-bold text-white">HomeBase</span>
            </div>
            <p className="text-[13px] text-[#B8D6D4] leading-relaxed max-w-xs">{t.footerBio}</p>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">{t.footerCols.links}</h4>
            <ul className="space-y-2 text-[#D1E5E4]">
              {t.nav.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => scrollTo(item.id)}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">{t.footerCols.portals}</h4>
            <ul className="space-y-2 text-[#D1E5E4]">
              <li>
                <Link to="/login" className="hover:text-white inline-flex items-center gap-1">
                  {t.footerPortalLinks.owner} <ChevronRight className="h-3.5 w-3.5 text-[#17CF97]" />
                </Link>
              </li>
              <li>
                <Link
                  to="/register?join=HB-AZIZUL"
                  className="hover:text-white inline-flex items-center gap-1"
                >
                  {t.footerPortalLinks.resident} <ChevronRight className="h-3.5 w-3.5 text-[#17CF97]" />
                </Link>
              </li>
              <li>
                <Link
                  to="/super-admin/login"
                  className="hover:text-white inline-flex items-center gap-1"
                >
                  {t.footerPortalLinks.superAdmin} <ChevronRight className="h-3.5 w-3.5 text-[#17CF97]" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-[13px]">
            <h4 className="font-semibold text-white">{t.footerCols.contact}</h4>
            <ul className="space-y-2 text-[#D1E5E4]">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#17CF97] shrink-0" />
                <span>{t.footerLocation}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#17CF97] shrink-0" />
                <a href="mailto:onboarding@homebase.com.bd" className="hover:text-white transition-colors">
                  onboarding@homebase.com.bd
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#17CF97] shrink-0" />
                <span>{lang === 'en' ? 'Demo Join Code: HB-AZIZUL' : 'ডেমো জয়েন কোড: HB-AZIZUL'}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#1D4040]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#B8D6D4]">
            <span>{t.footerCopyright}</span>
            <div className="inline-flex items-center rounded-full border border-[#2D5D5D] bg-[#122D2D] p-0.5 text-[11.5px] font-semibold">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  lang === 'en' ? 'bg-[#147A6E] text-white' : 'text-[#D1E5E4] hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  lang === 'bn' ? 'bg-[#147A6E] text-white' : 'text-[#D1E5E4] hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* 11. Request Setup / Demo Modal */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-[#E2E8F0] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-bold text-[#0F172A]">
              {lang === 'en'
                ? `${t.modal.titlePrefix} ${selectedTier} ${t.modal.titleSuffix}`
                : `${selectedTier} ${t.modal.titleSuffix}`}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#475569]">
              {t.modal.desc}
            </DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="py-4 space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-4 text-[13px] text-[#1E293B] space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-700">
                  <Check className="h-4 w-4" /> {t.modal.recordedTitle}
                </div>
                <p>
                  {t.modal.recordedPrefix} {inquiryForm.name}
                  {t.modal.recordedMid} <strong>{selectedTier}</strong> {t.modal.recordedSuffix}
                </p>
                <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-[12px] text-[#334155] space-y-0.5">
                  {inquiryReceipt?.inquiry_code && (
                    <div><strong>Reference:</strong> <span className="font-mono text-[#147A6E]">{inquiryReceipt.inquiry_code}</span></div>
                  )}
                  <div><strong>Plan:</strong> {selectedTier}</div>
                  <div><strong>Name:</strong> {inquiryForm.name}</div>
                  <div><strong>Phone:</strong> {inquiryForm.phone}</div>
                  {inquiryForm.units && <div><strong>Portfolio:</strong> {inquiryForm.units}</div>}
                </div>
                <p className="font-mono text-[11.5px] text-[#0F172A] pt-0.5">{t.modal.contactLine}</p>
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
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[12.5px] font-semibold text-[#0F172A] hover:bg-[#F4F7FA]"
                >
                  {lang === 'en' ? 'Copy Summary' : 'সারাংশ কপি করুন'}
                </button>
                <a
                  href={`mailto:onboarding@homebase.com.bd?subject=${encodeURIComponent(
                    `HomeBase ${selectedTier} Setup Inquiry`
                  )}&body=${encodeURIComponent(
                    `Hello HomeBase Team,\n\nI would like a demo/setup walkthrough.\nPlan: ${selectedTier}\nName: ${inquiryForm.name}\nPhone: ${inquiryForm.phone}\nPortfolio: ${inquiryForm.units || 'Not specified'}\n`
                  )}`}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#122D2D] hover:bg-[#193d3d] text-white text-[12.5px] font-semibold"
                >
                  {lang === 'en' ? 'Open Email Draft' : 'ইমেইল ড্রাফট খুলুন'}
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
                  className="h-9 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F4F7FA]"
                >
                  {t.modal.close}
                </button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-3.5">
              {inquiryError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700">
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
              <p className="text-[11.5px] text-[#475569]">{t.modal.note}</p>
              <DialogFooter className="gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F4F7FA]"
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
