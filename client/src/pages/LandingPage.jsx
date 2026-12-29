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
  Gauge,
  ShieldCheck,
  FileText,
  ArrowRight,
  Menu,
  X,
  Check,
  Minus,
  Download,
} from 'lucide-react';

const PREVIEW_VIEWS = [
  { id: 'dashboard', label: 'Owner Dashboard', path: 'app.homebase.com.bd/dashboard' },
  { id: 'billing', label: 'Monthly Billing & FIFO', path: 'app.homebase.com.bd/billing/invoices' },
  { id: 'portal', label: 'Resident Portal', path: 'app.homebase.com.bd/portal/lease' },
];

const FEATURE_PILLARS = [
  {
    icon: Building2,
    title: 'Portfolio & Vacancy Ledger',
    description:
      'Track multi-building floors, flat specs, rent roll, and monthly vacancy loss without manual registers.',
    code: 'BLD- · FLR- · UNT-',
  },
  {
    icon: Gauge,
    title: 'Metered & Pro-Rata Billing',
    description:
      'Mid-month pro-rata rent, previous-vs-current utility readings, advance auto-adjustment, and FIFO dues settlement.',
    code: 'MTR- · INV- · MR-',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Resident Onboarding',
    description:
      'Shareable workspace Join Codes and QR links, NID verification gates, and a mobile-friendly resident portal.',
    code: 'HB-CODE · TEN- · AGR-',
  },
  {
    icon: FileText,
    title: 'Operations & Official PDFs',
    description:
      'Maintenance tickets linked directly to building expenses, plus printable Invoices, Receipts, Agreements, and Move-Out Settlements.',
    code: 'MNT- · EXP- · PDF',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Set up buildings & units',
    body: 'Register properties, generate floors and flats, and define fixed or metered utility tariffs.',
  },
  {
    num: '02',
    title: 'Verify & move tenants in',
    body: 'Residents apply using your workspace Join Code (HB-AZIZUL) or invite link; approve NID and activate the lease in one flow.',
  },
  {
    num: '03',
    title: 'Enter meters & run billing',
    body: 'Missing-meter pre-checks catch unentered readings before generating idempotent monthly invoices.',
  },
  {
    num: '04',
    title: 'Collect, repair & settle',
    body: 'Record bKash, Nagad, bank, or cash payments with instant PDF receipts, dispatch repairs, and generate Move-Out settlements cleanly.',
  },
];

const ROLES = [
  {
    id: 'owner',
    label: 'Property Owner',
    scope: 'Full workspace',
    summary: 'Complete portfolio, billing, staff delegation, and license management.',
    handles: [
      'Creates buildings, floors, units, and utility bill schedules',
      'Generates monthly invoices, records collections, and voids erroneous receipts',
      'Approves or rejects resident NID applications and issues invite links',
      'Delegates 13 granular permission codes and rotates the Workspace Join Code / QR',
    ],
    boundaries: [
      'Strictly isolated to own owner_id workspace rows and documents',
      'Cannot view or modify other landlords’ buildings, tenants, or ledgers',
    ],
  },
  {
    id: 'manager',
    label: 'Property Manager',
    scope: 'Delegated RBAC',
    summary: 'Runs daily leasing, meters, and collections inside assigned permissions.',
    handles: [
      'Updates flat inventory and reviews incoming tenant KYC applications',
      'Enters monthly sub-meter readings and collects FIFO rent payments',
      'Executes move-ins, lease renewals, and move-out settlement calculations',
      'Reads financial and occupancy reports when report.view is granted',
    ],
    boundaries: [
      'Cannot manage staff accounts or delegate staff.manage permissions',
      'Blocked from license billing, activity audit logs, and bill type definitions',
    ],
  },
  {
    id: 'maintenance',
    label: 'Maintenance Staff',
    scope: 'Service desk',
    summary: 'Resolves unit repair tickets, tracks mechanics, and posts notices.',
    handles: [
      'Updates open maintenance work orders and logs turnaround costs',
      'Maintains mechanic phone directory for electrical, plumbing, and civil work',
      'Replies to resident complaints using minimal scoped tenant target labels',
      'Reads and publishes building advisories and scheduled utility notices',
    ],
    boundaries: [
      'Blocked from /tenants, /payments, /invoices, and /staff with HTTP 403',
      'No access to rent roll figures, NID documents, or financial audit logs',
    ],
  },
  {
    id: 'tenant',
    label: 'Tenant / Resident',
    scope: 'Self-service portal',
    summary: 'Views own lease, pays monthly dues, and tracks meter consumption.',
    handles: [
      'Applies privately via landlord’s Workspace Join Code or QR link',
      'Uploads NID / passport and photo for landlord verification',
      'Downloads own invoices, money receipts, and tenancy agreement PDFs',
      'Inspects monthly meter reading history, deposit balance, and open tickets',
    ],
    boundaries: [
      'Blocked from all admin list routes and workspace /notices with HTTP 403',
      'IDOR checks restrict PDF and API reads strictly to the authenticated tenant',
    ],
  },
  {
    id: 'superadmin',
    label: 'Super Admin',
    scope: 'Platform control',
    summary: 'Provisions landlord workspaces and verifies maintenance renewals.',
    handles: [
      'Onboards new Property Owner accounts with seeded bill types and Join Code',
      'Monitors active, grace-period, read-only, and suspended client licenses',
      'Approves or rejects bKash, Nagad, and bank renewal transaction IDs',
      'Tracks platform setup fees and recurring maintenance revenue totals',
    ],
    boundaries: [
      'Uses a separate sign-in route at /super-admin/login',
      'Operates on licensing metadata without editing resident lease entries',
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
    yearly: '৳10,000',
    description: 'For single-building owners replacing paper registers and spreadsheets.',
    featured: false,
    items: [
      'Buildings, floors, rent roll, and vacancy tracking',
      'Metered utility billing and FIFO rent allocation',
      'NID verification gate and Resident Portal with Join QR',
      'Branded PDF invoices, receipts, leases, and settlements',
      'bKash, Nagad, and bank maintenance renewal',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    units: 'Up to 50 units',
    setup: '৳18,000',
    monthly: '৳1,800',
    yearly: '৳18,000',
    description: 'For multi-building portfolios with a property manager and repair team.',
    featured: true,
    items: [
      'Everything in Starter with zero per-tenant fees',
      'Granular Manager and Maintenance Staff RBAC roles',
      'Mechanics directory and auto-linked repair expenses',
      'Activity audit log and lease expiry monitoring',
      'Guided onboarding for Dhaka management teams',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    units: '100+ units',
    setup: 'Custom',
    monthly: 'Custom',
    yearly: 'Custom',
    description: 'For real estate groups managing multi-site residential estates.',
    featured: false,
    items: [
      'Unlimited buildings and high-volume unit portfolios',
      'Custom branding, domain, and cloud storage quotas',
      'Excel and legacy register data import assistance',
      'SMTP or Resend email delivery setup included',
      'Dedicated annual SLA and priority support',
    ],
  },
];

const DEMO_ACCOUNTS = [
  { role: 'Owner', detail: 'Full portfolio, billing, staff & QR' },
  { role: 'Manager', detail: 'Delegated leasing, meters & dues' },
  { role: 'Maintenance Staff', detail: 'Tickets, mechanics & notices' },
  { role: 'Tenant', detail: 'Lease PDF, bills & code HB-AZIZUL' },
];

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePreview, setActivePreview] = useState('dashboard');
  const [activeRoleId, setActiveRoleId] = useState('owner');
  const [billingCycle, setBillingCycle] = useState('yearly');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState('Growth');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', units: '' });

  const activeRole = ROLES.find((r) => r.id === activeRoleId) || ROLES[0];
  const currentPreviewMeta = PREVIEW_VIEWS.find((v) => v.id === activePreview) || PREVIEW_VIEWS[0];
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
    <div className="min-h-screen flex flex-col bg-white text-[#111827] antialiased overflow-x-clip">
      {/* 1. Minimal Sticky Header */}
      <header className="sticky top-0 z-40 h-16 bg-white/90 backdrop-blur-md border-b border-[#E5EAEB]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <HomeBaseIcon className="h-7 w-7 shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight text-[#111827]">
              HomeBase
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {[
              ['product', 'Product'],
              ['workflow', 'Workflow'],
              ['roles', 'Roles'],
              ['pricing', 'Pricing'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className="text-sm text-[#5F6C72] hover:text-[#111827] transition-colors"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-5 shrink-0">
            {isAuthenticated && user ? (
              <Link
                to={workspaceRoute}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#122D2D] hover:bg-[#1A3E3E] text-white text-sm font-medium transition-colors"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?join=HB-AZIZUL"
                  className="text-sm text-[#5F6C72] hover:text-[#111827] transition-colors"
                >
                  Resident Join
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center h-9 px-4 rounded-lg bg-[#122D2D] hover:bg-[#1A3E3E] text-white text-sm font-medium transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden h-9 w-9 rounded-lg border border-[#E5EAEB] bg-white flex items-center justify-center text-[#111827]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#E5EAEB] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1">
              {[
                ['product', 'Product'],
                ['workflow', 'Workflow'],
                ['roles', 'Roles'],
                ['pricing', 'Pricing'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  className="text-left px-2 py-2 text-sm text-[#5F6C72] hover:text-[#111827]"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E5EAEB] flex flex-col gap-2">
              {isAuthenticated && user ? (
                <Link
                  to={workspaceRoute}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg bg-[#122D2D] text-white text-sm font-medium"
                >
                  Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-lg bg-[#122D2D] text-white text-sm font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register?join=HB-AZIZUL"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center h-10 rounded-lg border border-[#E5EAEB] text-[#111827] text-sm font-medium"
                  >
                    Resident Join
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Editorial Light Hero + Interactive Product Frame */}
      <section id="product" className="relative bg-white overflow-hidden scroll-mt-16">
        {/* Subtle architectural hairline grid fading cleanly to white */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, #E5EAEB 1px, transparent 1px), linear-gradient(to bottom, #E5EAEB 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            opacity: 0.45,
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 70%)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 70%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 sm:pb-24">
          {/* Top Copy Block */}
          <div className="max-w-3xl">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#147A6E]">
              Residential Property Software · Bangladesh
            </p>
            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.08] tracking-[-0.035em] text-[#111827]">
              Rent collection, metered bills, and tenant records in one ledger.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5F6C72] max-w-2xl leading-relaxed">
              Built for residential building owners and property managers in Bangladesh. Replace registers and spreadsheets with structured leases, automated utility billing, and verifiable PDF receipts.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-medium transition-colors"
              >
                Launch Live Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?join=HB-AZIZUL"
                className="inline-flex items-center justify-center h-11 px-5 rounded-lg border border-[#D4DCDF] bg-white hover:bg-[#F7F9FA] text-[#111827] text-sm font-medium transition-colors"
              >
                Join with Code (HB-AZIZUL)
              </Link>
            </div>

            <p className="mt-6 text-xs text-[#6B7280] tracking-[0.01em]">
              BDT (৳) Lakh Formatting &nbsp;·&nbsp; 5-Role Access Control &nbsp;·&nbsp; 4 Official PDF Formats &nbsp;·&nbsp; Multi-Tenant Isolation
            </p>
          </div>

          {/* Full-Width Interactive Browser Product Frame */}
          <div className="mt-12 rounded-xl border border-[#D8E2E4] bg-white shadow-[0_20px_50px_-24px_rgba(18,45,45,0.18)] overflow-hidden">
            {/* Browser Chrome Bar + View Switcher */}
            <div className="bg-[#F7F9FA] border-b border-[#E5EAEB] px-3 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D4DCDF]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D4DCDF]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D4DCDF]" />
                </div>
                <div className="font-mono text-[11px] text-[#5F6C72] truncate">
                  {currentPreviewMeta.path}
                </div>
              </div>

              <div className="flex items-center gap-1 bg-white border border-[#E5EAEB] rounded-lg p-0.5 overflow-x-auto max-w-full">
                {PREVIEW_VIEWS.map((view) => {
                  const isActive = view.id === activePreview;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setActivePreview(view.id)}
                      className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[#122D2D] text-white'
                          : 'text-[#5F6C72] hover:text-[#111827]'
                      }`}
                    >
                      {view.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frame Viewport: 1. Owner Dashboard */}
            {activePreview === 'dashboard' && (
              <div className="flex min-h-[370px] bg-[#F7F9FA]">
                {/* Miniature Sidebar */}
                <aside className="hidden md:flex flex-col w-[188px] shrink-0 bg-[#122D2D] text-[#C2D8D8] p-3 border-r border-[#1D4040]">
                  <div className="flex items-center gap-2 px-1.5 pb-4 mb-3 border-b border-[#1D4040]">
                    <HomeBaseIcon className="h-5 w-5 shrink-0" />
                    <span className="text-[12.5px] font-semibold text-white">HomeBase</span>
                  </div>
                  <div className="space-y-4 text-[11.5px]">
                    <div>
                      <div className="px-2 mb-1 text-[9px] uppercase tracking-[0.08em] text-[#698E8E]">
                        Portfolio
                      </div>
                      <div className="px-2 py-1.5 rounded-md bg-[#147A6E] text-white font-medium">
                        Dashboard
                      </div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Buildings (BLD-)</div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Units &amp; occupancy</div>
                    </div>
                    <div>
                      <div className="px-2 mb-1 text-[9px] uppercase tracking-[0.08em] text-[#698E8E]">
                        Billing
                      </div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Meter readings</div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Invoices</div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Payments</div>
                    </div>
                    <div>
                      <div className="px-2 mb-1 text-[9px] uppercase tracking-[0.08em] text-[#698E8E]">
                        Operations
                      </div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Maintenance</div>
                      <div className="px-2 py-1.5 text-[#A5C2C2]">Reports</div>
                    </div>
                  </div>
                </aside>

                {/* Main Preview Content */}
                <div className="flex-1 min-w-0 p-4 sm:p-5 space-y-4">
                  {/* Dark Teal KPI Hero Strip */}
                  <div className="rounded-lg bg-[#122E2E] border border-[#234949] p-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Occupancy', value: '80%', sub: '16 / 20 units leased' },
                      { label: 'Billed (Dec)', value: '৳5,43,722', sub: 'Rent + utilities' },
                      { label: 'Collected', value: '82%', sub: '৳4,45,852 received' },
                      { label: 'Net Operating Income', value: '৳3,05,057', sub: 'After repair expenses' },
                    ].map((kpi) => (
                      <div key={kpi.label} className="min-w-0">
                        <div className="text-[10px] uppercase tracking-[0.08em] text-[#84A7A7]">
                          {kpi.label}
                        </div>
                        <div className="mt-1 text-lg sm:text-[21px] font-semibold text-white tabular-nums tracking-tight">
                          {kpi.value}
                        </div>
                        <div className="text-[10.5px] text-[#A5C2C2] mt-0.5 truncate">{kpi.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Ledger Table Preview */}
                  <div className="rounded-lg border border-[#E5EAEB] bg-white overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#E5EAEB] flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#111827]">
                        Recent Billing &amp; Collection Ledger
                      </span>
                      <span className="font-mono text-[10.5px] text-[#5F6C72]">
                        BLD-006 · Subash Villa
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[12px]">
                        <thead>
                          <tr className="bg-[#F7F9FA] border-b border-[#E5EAEB] text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">
                            <th className="px-4 py-2 font-medium">Reference</th>
                            <th className="px-4 py-2 font-medium">Unit &amp; Resident</th>
                            <th className="px-4 py-2 font-medium">Method</th>
                            <th className="px-4 py-2 font-medium text-right">Amount</th>
                            <th className="px-4 py-2 font-medium text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5EAEB]">
                          {[
                            {
                              ref: 'INV-202612-0014',
                              unit: 'Flat 4B · Tanvir Ahmed',
                              method: 'bKash',
                              amt: '৳26,500',
                              status: 'PAID',
                              cls: 'text-[#059669] bg-emerald-50 border-emerald-200',
                            },
                            {
                              ref: 'MR-202612-0009',
                              unit: 'Flat 3A · Nusrat Jahan',
                              method: 'Nagad',
                              amt: '৳22,000',
                              status: 'RECEIPT',
                              cls: 'text-[#0F766E] bg-[#E6F4F2] border-[#147A6E]/25',
                            },
                            {
                              ref: 'INV-202612-0018',
                              unit: 'Flat 2B · Mahmud Hasan',
                              method: 'Bank',
                              amt: '৳15,000',
                              status: 'PARTIAL',
                              cls: 'text-[#B45309] bg-amber-50 border-amber-200',
                            },
                            {
                              ref: 'EXP-0134',
                              unit: 'BLD-006 · Lift Servicing',
                              method: 'Cash',
                              amt: '৳8,400',
                              status: 'EXPENSE',
                              cls: 'text-[#475569] bg-[#F7F9FA] border-[#D4DCDF]',
                            },
                          ].map((r) => (
                            <tr key={r.ref}>
                              <td className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#111827] whitespace-nowrap">
                                {r.ref}
                              </td>
                              <td className="px-4 py-2.5 text-[#374151] whitespace-nowrap">
                                {r.unit}
                              </td>
                              <td className="px-4 py-2.5 text-[#5F6C72] whitespace-nowrap">
                                {r.method}
                              </td>
                              <td className="px-4 py-2.5 text-right font-medium text-[#111827] tabular-nums whitespace-nowrap">
                                {r.amt}
                              </td>
                              <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-medium ${r.cls}`}
                                >
                                  {r.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Frame Viewport: 2. Monthly Billing & FIFO */}
            {activePreview === 'billing' && (
              <div className="min-h-[370px] bg-[#F7F9FA] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 rounded-lg border border-[#E5EAEB] bg-white overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E5EAEB] flex items-center justify-between">
                    <div>
                      <div className="text-[12.5px] font-semibold text-[#111827]">
                        Metered Electricity Run · Dec 2026
                      </div>
                      <div className="text-[11px] text-[#5F6C72]">
                        Tariff: ৳10.00 / unit · Missing-meter check passed
                      </div>
                    </div>
                    <span className="font-mono text-[10.5px] text-[#147A6E] bg-[#E6F4F2] border border-[#147A6E]/20 px-2 py-0.5 rounded">
                      MTR-BATCH
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="bg-[#F7F9FA] border-b border-[#E5EAEB] text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">
                          <th className="px-4 py-2 font-medium">Unit</th>
                          <th className="px-4 py-2 font-medium text-right">Reading</th>
                          <th className="px-4 py-2 font-medium text-right">Meter Bill</th>
                          <th className="px-4 py-2 font-medium text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5EAEB]">
                        {[
                          { unit: '4B · T-901', reading: '100 → 250 (150 u)', bill: '৳1,500', status: 'PAID', cls: 'text-[#059669] bg-emerald-50 border-emerald-200' },
                          { unit: '3A · Flat 3A', reading: '410 → 590 (180 u)', bill: '৳1,800', status: 'PARTIAL', cls: 'text-[#B45309] bg-amber-50 border-amber-200' },
                          { unit: '2B · Flat 2B', reading: '820 → 945 (125 u)', bill: '৳1,250', status: 'OVERDUE', cls: 'text-[#B91C1C] bg-red-50 border-red-200' },
                          { unit: '1A · Flat 1A', reading: '205 → 315 (110 u)', bill: '৳1,100', status: 'PAID', cls: 'text-[#059669] bg-emerald-50 border-emerald-200' },
                        ].map((row) => (
                          <tr key={row.unit}>
                            <td className="px-4 py-3 font-medium text-[#111827] whitespace-nowrap">{row.unit}</td>
                            <td className="px-4 py-3 text-right font-mono text-[11px] text-[#5F6C72] tabular-nums whitespace-nowrap">{row.reading}</td>
                            <td className="px-4 py-3 text-right font-semibold text-[#111827] tabular-nums whitespace-nowrap">{row.bill}</td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-medium ${row.cls}`}>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* FIFO Allocation Card */}
                <div className="lg:col-span-5 rounded-lg border border-[#E5EAEB] bg-white p-4 sm:p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[#111827]">
                        FIFO Payment Allocation
                      </span>
                      <span className="text-[11px] font-medium text-[#5F6C72]">bKash · Lump Sum</span>
                    </div>
                    <div className="rounded-lg bg-[#F7F9FA] border border-[#E5EAEB] px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-xs text-[#5F6C72]">Collected Amount</span>
                      <span className="text-lg font-semibold text-[#122D2D] tabular-nums">৳25,000</span>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="rounded-lg border border-[#E5EAEB] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                        <div>
                          <div className="font-mono text-[11px] font-medium text-[#111827]">
                            INV-202611-0041 (Older)
                          </div>
                          <div className="text-[10.5px] text-[#5F6C72]">Due ৳20,000 → Allocated ৳20,000</div>
                        </div>
                        <span className="px-2 py-0.5 rounded border text-[10px] font-medium text-[#059669] bg-emerald-50 border-emerald-200">
                          PAID
                        </span>
                      </div>

                      <div className="rounded-lg border border-[#E5EAEB] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                        <div>
                          <div className="font-mono text-[11px] font-medium text-[#111827]">
                            INV-202612-0014 (Newer)
                          </div>
                          <div className="text-[10.5px] text-[#5F6C72]">Due ৳20,000 → Overflow ৳5,000</div>
                        </div>
                        <span className="px-2 py-0.5 rounded border text-[10px] font-medium text-[#B45309] bg-amber-50 border-amber-200">
                          PARTIAL
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E5EAEB] flex items-center justify-between text-[11px] text-[#5F6C72]">
                    <span>Remaining balance on newer invoice</span>
                    <span className="font-semibold text-[#111827] tabular-nums">৳15,000</span>
                  </div>
                </div>
              </div>
            )}

            {/* Frame Viewport: 3. Resident Portal */}
            {activePreview === 'portal' && (
              <div className="min-h-[370px] bg-[#F7F9FA] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Desktop Lease Card */}
                <div className="lg:col-span-7 rounded-lg border border-[#E5EAEB] bg-white p-5 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5EAEB]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-[#0F766E] bg-[#E6F4F2] border border-[#147A6E]/20 px-2 py-0.5 rounded">
                            AGR-0055
                          </span>
                          <span className="text-[13.5px] font-semibold text-[#111827]">
                            Flat 4B · Subash Villa
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[#5F6C72] mt-1">
                          Active tenancy · 01 Jan 2026 to 31 Dec 2026
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded border text-[10px] font-medium text-[#059669] bg-emerald-50 border-emerald-200">
                        ACTIVE
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[12px]">
                      <div className="rounded-lg bg-[#F7F9FA] border border-[#E5EAEB] p-3">
                        <div className="text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">Monthly Rent</div>
                        <div className="mt-1 font-semibold text-[#111827] tabular-nums">৳20,000</div>
                      </div>
                      <div className="rounded-lg bg-[#F7F9FA] border border-[#E5EAEB] p-3">
                        <div className="text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">Security Held</div>
                        <div className="mt-1 font-semibold text-[#111827] tabular-nums">৳40,000</div>
                      </div>
                      <div className="col-span-2 sm:col-span-1 rounded-lg bg-[#F7F9FA] border border-[#E5EAEB] p-3">
                        <div className="text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">Dec Meter</div>
                        <div className="mt-1 font-semibold text-[#111827] tabular-nums">150 units</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E5EAEB] flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCDF] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#111827]">
                      <Download className="h-3.5 w-3.5 text-[#147A6E]" />
                      Agreement PDF
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCDF] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#111827]">
                      <Download className="h-3.5 w-3.5 text-[#147A6E]" />
                      Receipt MR-202612-0009
                    </span>
                  </div>
                </div>

                {/* Mobile Resident Payment View */}
                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-[300px] rounded-2xl border border-[#D8E2E4] bg-white overflow-hidden">
                    <div className="bg-[#122D2D] px-4 py-3 text-white flex items-center justify-between">
                      <span className="text-[12px] font-semibold">Resident App View</span>
                      <span className="font-mono text-[10px] text-[#A5C2C2]">HB-AZIZUL</span>
                    </div>
                    <div className="p-4 space-y-3.5">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.06em] text-[#5F6C72]">
                          December Balance Due
                        </div>
                        <div className="mt-0.5 text-2xl font-semibold text-[#111827] tabular-nums">
                          ৳21,500
                        </div>
                        <div className="text-[11px] text-[#5F6C72]">
                          Rent ৳20,000 + Electricity ৳1,500
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded-lg border border-[#E5EAEB] bg-[#F7F9FA] py-2 text-center font-medium text-[#111827]">
                          bKash
                        </div>
                        <div className="rounded-lg border border-[#E5EAEB] bg-[#F7F9FA] py-2 text-center font-medium text-[#111827]">
                          Nagad
                        </div>
                      </div>
                      <div className="h-9 rounded-lg bg-[#147A6E] text-white text-[12px] font-medium flex items-center justify-center">
                        Pay Invoice &amp; Get Receipt
                      </div>
                      <div className="text-[10.5px] text-[#6B7280] text-center">
                        Only own lease &amp; invoices accessible (RBAC enforced)
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Architectural 4-Column Feature Matrix (Hairline Bento) */}
      <section className="bg-[#F7F9FA] border-y border-[#E5EAEB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#147A6E]">
              Core Architecture
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111827]">
              Built around how buildings actually run.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5EAEB] border border-[#E5EAEB] rounded-xl overflow-hidden">
            {FEATURE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white p-6 flex flex-col justify-between gap-6">
                  <div>
                    <Icon className="h-[18px] w-[18px] text-[#147A6E]" strokeWidth={1.75} />
                    <h3 className="mt-4 text-[15px] font-semibold text-[#111827] leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] text-[#5F6C72] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="font-mono text-[11px] text-[#6B7280] pt-3 border-t border-[#E5EAEB]">
                    {item.code}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. How a Monthly Cycle Works (2-Column Editorial Split) */}
      <section id="workflow" className="bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#147A6E]">
              Monthly Workflow
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111827]">
              From vacant flat to settled rent in four steps.
            </h2>
            <p className="mt-3 text-[15px] text-[#5F6C72] leading-relaxed">
              Every action follows the same sequence landlords already run each month—with hard database checks preventing double-booking, negative meter reads, and duplicate invoices.
            </p>
          </div>

          <div className="lg:col-span-7 border-b border-[#E5EAEB]">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="py-6 border-t border-[#E5EAEB] grid grid-cols-12 gap-4 items-start"
              >
                <div className="col-span-2 sm:col-span-1 font-mono text-xs text-[#147A6E] pt-1">
                  {step.num}
                </div>
                <div className="col-span-10 sm:col-span-11">
                  <h3 className="text-[16px] font-semibold text-[#111827]">{step.title}</h3>
                  <p className="mt-1.5 text-[14px] text-[#5F6C72] leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Interactive 5-Role Permission Directory */}
      <section id="roles" className="bg-[#F7F9FA] border-y border-[#E5EAEB] scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#147A6E]">
              Access Control
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111827]">
              Five roles with enforced boundaries.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Vertical Role Selector */}
            <div className="lg:col-span-4 border-t border-[#E5EAEB] lg:border-t-0 divide-y divide-[#E5EAEB] lg:border-l lg:border-[#E5EAEB]">
              {ROLES.map((role) => {
                const isActive = role.id === activeRoleId;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setActiveRoleId(role.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors border-l-2 -ml-px ${
                      isActive
                        ? 'border-l-[#147A6E] bg-white'
                        : 'border-l-transparent hover:bg-white/60'
                    }`}
                  >
                    <div
                      className={`text-[14px] font-semibold ${
                        isActive ? 'text-[#111827]' : 'text-[#5F6C72]'
                      }`}
                    >
                      {role.label}
                    </div>
                    <div className="text-[12px] text-[#6B7280] mt-0.5 line-clamp-1">
                      {role.summary}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Detail Panel */}
            <div className="lg:col-span-8 rounded-xl border border-[#E5EAEB] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5EAEB]">
                <div>
                  <h3 className="text-xl font-semibold text-[#111827]">{activeRole.label}</h3>
                  <p className="text-[13.5px] text-[#5F6C72] mt-1">{activeRole.summary}</p>
                </div>
                <span className="font-mono text-[11px] font-medium text-[#147A6E] bg-[#F7F9FA] border border-[#E5EAEB] px-2.5 py-1 rounded">
                  {activeRole.scope}
                </span>
              </div>

              <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#5F6C72] mb-3">
                    What they handle
                  </h4>
                  <ul className="space-y-2.5 text-[13.5px] text-[#111827]">
                    {activeRole.handles.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5" strokeWidth={2} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#5F6C72] mb-3">
                    Enforced boundaries
                  </h4>
                  <ul className="space-y-2.5 text-[13.5px] text-[#5F6C72]">
                    {activeRole.boundaries.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Minus className="h-4 w-4 text-[#9CA3AF] shrink-0 mt-0.5" strokeWidth={2} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Transparent Pricing (Setup + Maintenance) */}
      <section id="pricing" className="bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#147A6E]">
                Pricing
              </p>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111827]">
                One-time setup, predictable maintenance.
              </h2>
              <p className="mt-2 text-[14.5px] text-[#5F6C72]">
                No per-tenant fees. Renew monthly or yearly via bKash, Nagad, or bank transfer.
              </p>
            </div>

            {/* Monthly / Yearly Toggle */}
            <div className="inline-flex self-start md:self-auto rounded-lg border border-[#E5EAEB] bg-[#F7F9FA] p-1">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-[#111827] border border-[#E5EAEB]'
                    : 'text-[#5F6C72] hover:text-[#111827] border border-transparent'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-white text-[#111827] border border-[#E5EAEB]'
                    : 'text-[#5F6C72] hover:text-[#111827] border border-transparent'
                }`}
              >
                Yearly · 2 months free
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {PRICING_TIERS.map((tier) => {
              const maintenanceLabel =
                tier.monthly === 'Custom'
                  ? 'Custom'
                  : billingCycle === 'yearly'
                  ? tier.yearly
                  : tier.monthly;
              const cycleSuffix =
                tier.monthly === 'Custom'
                  ? ''
                  : billingCycle === 'yearly'
                  ? '/yr'
                  : '/mo';

              return (
                <div
                  key={tier.id}
                  className={`rounded-xl border border-[#E5EAEB] bg-white p-6 flex flex-col justify-between ${
                    tier.featured ? 'border-t-2 border-t-[#147A6E]' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[16px] font-semibold text-[#111827]">{tier.name}</h3>
                      {tier.featured ? (
                        <span className="text-[11px] font-medium text-[#147A6E]">
                          Recommended
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#6B7280]">{tier.units}</span>
                      )}
                    </div>
                    {tier.featured && (
                      <div className="text-[11.5px] font-medium text-[#5F6C72] mt-0.5">
                        {tier.units}
                      </div>
                    )}
                    <p className="mt-2.5 text-[13.5px] text-[#5F6C72] leading-relaxed">
                      {tier.description}
                    </p>

                    <div className="my-6 py-4 border-y border-[#E5EAEB] space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] text-[#5F6C72]">One-time setup fee</span>
                        <span className="text-[19px] font-semibold text-[#111827] tabular-nums">
                          {tier.setup}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] text-[#5F6C72]">Ongoing maintenance</span>
                        <span className="text-[15px] font-semibold text-[#147A6E] tabular-nums">
                          {maintenanceLabel}
                          {cycleSuffix && (
                            <span className="text-[12px] font-normal text-[#6B7280]">
                              {cycleSuffix}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-[13px] text-[#374151]">
                      {tier.items.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <Check
                            className="h-4 w-4 text-[#147A6E] shrink-0 mt-0.5"
                            strokeWidth={1.75}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSetupModal(tier.name)}
                    className={`mt-8 w-full h-10 rounded-lg text-sm font-medium transition-colors ${
                      tier.featured
                        ? 'bg-[#147A6E] hover:bg-[#0F5E55] text-white'
                        : 'border border-[#D4DCDF] bg-white hover:bg-[#F7F9FA] text-[#111827]'
                    }`}
                  >
                    Request Setup / Demo
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Utilitarian Live Demo Strip */}
      <section className="bg-[#F7F9FA] border-t border-[#E5EAEB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="rounded-xl border border-[#E5EAEB] bg-white px-5 py-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 min-w-0">
              <div className="text-[15px] font-semibold text-[#111827]">
                Explore the live system
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-[12px]">
                {DEMO_ACCOUNTS.map((acc) => (
                  <div key={acc.role} className="min-w-0">
                    <div className="font-medium text-[#111827]">{acc.role}</div>
                    <div className="text-[#6B7280] text-[11.5px] truncate">{acc.detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                to="/super-admin/login"
                className="text-xs font-medium text-[#5F6C72] hover:text-[#111827] transition-colors"
              >
                Super Admin
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-medium transition-colors"
              >
                Open Sign-In Page
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Single-Row Dark-Teal Footer */}
      <footer className="mt-auto bg-[#122D2D] text-[#C2D8D8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.5px]">
          <div className="flex items-center gap-2.5">
            <HomeBaseIcon className="h-6 w-6 shrink-0" />
            <span className="font-semibold text-white">HomeBase</span>
            <span className="text-[#84A7A7] hidden sm:inline">
              · Residential Property Management, Dhaka
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[#A5C2C2]">
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register?join=HB-AZIZUL" className="hover:text-white transition-colors">
              Resident Join
            </Link>
            <Link to="/super-admin/login" className="hover:text-white transition-colors">
              Super Admin
            </Link>
            <span className="text-[#84A7A7]">© 2026 HomeBase</span>
          </div>
        </div>
      </footer>

      {/* Request Setup / Demo Modal */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="max-w-md rounded-xl border-[#E5EAEB] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-semibold text-[#111827]">
              Request {selectedTier} Setup
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#5F6C72]">
              Share your building count and phone number for a Dhaka onboarding walkthrough.
            </DialogDescription>
          </DialogHeader>

          {inquirySubmitted ? (
            <div className="py-4 space-y-4">
              <div className="rounded-lg border border-[#E5EAEB] bg-[#F7F9FA] p-4 text-[13px] text-[#374151] space-y-2">
                <p className="font-semibold text-[#111827]">Inquiry recorded</p>
                <p className="text-[#5F6C72]">
                  Thanks, {inquiryForm.name}. To inspect the live system right now, sign in with the pre-seeded demo workspace or contact our onboarding desk directly:
                </p>
                <div className="pt-1 font-mono text-[12px] text-[#111827] space-y-1">
                  <div>WhatsApp: +880 1XXX-XXXXXX (placeholder)</div>
                  <div>Email: onboarding@homebase.com.bd</div>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-[#D4DCDF] text-sm font-medium text-[#111827] hover:bg-[#F7F9FA]"
                >
                  Close
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-medium"
                >
                  Open Sign-In
                </Link>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inq_name" className="text-xs font-medium text-[#374151]">
                  Full Name
                </Label>
                <Input
                  id="inq_name"
                  required
                  value={inquiryForm.name}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                  placeholder="Md. Rafiqul Islam"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_phone" className="text-xs font-medium text-[#374151]">
                  Phone / WhatsApp
                </Label>
                <Input
                  id="inq_phone"
                  required
                  value={inquiryForm.phone}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq_units" className="text-xs font-medium text-[#374151]">
                  Buildings &amp; Approx. Units
                </Label>
                <Input
                  id="inq_units"
                  value={inquiryForm.units}
                  onChange={(e) => setInquiryForm({ ...inquiryForm, units: e.target.value })}
                  placeholder="2 buildings, 24 flats in Uttara"
                />
              </div>
              <p className="text-[11.5px] text-[#6B7280]">
                Onboarding desk (placeholder): +880 1XXX-XXXXXX · onboarding@homebase.com.bd
              </p>
              <DialogFooter className="gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-[#D4DCDF] text-sm font-medium text-[#111827] hover:bg-[#F7F9FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-sm font-medium"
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
