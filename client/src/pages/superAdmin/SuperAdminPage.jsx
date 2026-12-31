import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { formatMoney, formatDate, formatEntityId, formatHumanLabel, formatPaymentMethod, getTodayDhaka } from '@/lib/utils';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { TopbarSearch } from '@/components/common/TopbarSearch';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  Plus,
  LogOut,
  ShieldCheck,
  CalendarPlus,
  Ban,
  Play,
  Settings2,
  RefreshCw,
  Check,
  X,
  Building2,
  Loader2,
  LayoutDashboard,
  Layers,
  Inbox,
  Menu,
  Eye,
  ArrowRight,
  DoorOpen,
  UserPlus,
  Pencil,
  Copy,
  KeyRound,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
} from 'recharts';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PAGE_SIZE = 10;

const PLAN_BADGE_MAP = {
  starter: 'bg-sky-50 text-sky-800 border-sky-200',
  growth: 'bg-teal-50 text-teal-800 border-teal-200',
  enterprise: 'bg-violet-50 text-violet-800 border-violet-200',
};

const INQUIRY_STATUS_MAP = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  CONTACTED: 'bg-sky-50 text-sky-800 border-sky-200',
  CONVERTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ARCHIVED: 'bg-slate-100 text-slate-700 border-slate-200',
};

const SECTION_META = {
  overview: {
    title: 'Overview',
    subtitle: 'Summary of clients, revenue, and pending requests.',
  },
  clients: {
    title: 'Client Workspaces',
    subtitle: 'View and manage client accounts and licenses.',
  },
  renewals: {
    title: 'Renewals & Billing',
    subtitle: 'Review renewal payments from clients.',
  },
  plans: {
    title: 'Plans & Pricing',
    subtitle: 'Changes here update your public pricing page.',
  },
  leads: {
    title: 'Setup Leads',
    subtitle: 'Client setup requests from your website.',
  },
};

function formatBillingCycle(cycle) {
  if (!cycle) return '—';
  const c = String(cycle).toUpperCase();
  if (c === 'HALF_YEARLY') return 'Half-Yearly';
  if (c === 'YEARLY') return 'Yearly';
  return formatHumanLabel(cycle);
}

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
  let out = 'Hb';
  for (let i = 0; i < 8; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const PLAN_FEATURE_HUMAN_MAP = {
  'up to 2 buildings & 20 rentable units with vacancy tracking': 'Up to 2 buildings and 20 units',
  'metered utility billing & fifo rent collection': 'Monthly rent & meter billing',
  'nid kyc & resident portal with join code + qr': 'Tenant portal with QR code',
  '4 official executive teal pdf formats': 'Official PDF invoices & receipts',
  'bkash, nagad & bank maintenance renewals': 'Easy bKash, Nagad & bank renewals',
  'up to 10 buildings & 50 units with zero per-tenant fees': 'Up to 10 buildings and 50 units',
  'granular manager & maintenance staff rbac': 'Manager & staff permissions',
  'mechanics directory & auto-linked repair expenses': 'Repair & expense tracking',
  'owner-only deletion & void audit trail + lease expiry alerts': 'Owner alerts for deleted records',
  'workspace branding & custom join code management': 'Custom workspace branding & QR',
  'unlimited buildings & high-volume units': 'Unlimited buildings & units',
  'full rbac team delegation & multi-building rent roll': 'Full team & manager permissions',
  'official pdf statements (invoices, receipts, leases & settlements)': 'Official PDF invoices & receipts',
  'owner-only deletion & void snapshot audit log': 'Owner alerts for deleted records',
  'dedicated onboarding & platform email configuration': 'Dedicated onboarding support',
};

function humanizePlanFeature(text) {
  const key = String(text || '').trim().toLowerCase();
  return PLAN_FEATURE_HUMAN_MAP[key] || text;
}

export default function SuperAdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [owners, setOwners] = useState([]);
  const [payments, setPayments] = useState([]);
  const [plans, setPlans] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [ownerPage, setOwnerPage] = useState(1);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [paymentPage, setPaymentPage] = useState(1);

  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('ALL');
  const [inquiryPage, setInquiryPage] = useState(1);

  // Onboard Client Modal
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [onboardSubmitting, setOnboardSubmitting] = useState(false);
  const [onboardLead, setOnboardLead] = useState(null);
  const [createdHandover, setCreatedHandover] = useState(null);
  const [onboardForm, setOnboardForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    workspace_name: '',
    workspace_slug: '',
    slugEdited: false,
    plan_id: '',
    inquiry_id: '',
    billing_cycle: 'YEARLY',
    setup_fee_paid: '18000',
    maintenance_fee: '18000',
    max_units: '50',
    max_buildings: '10',
    grace_days: '7',
    notes: '',
  });

  // Details Modals (Client, Renewal, Setup Lead)
  const [detailOwner, setDetailOwner] = useState(null);
  const [detailRenewal, setDetailRenewal] = useState(null);
  const [detailInquiry, setDetailInquiry] = useState(null);

  // Edit License Modal
  const [editOwner, setEditOwner] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editForm, setEditForm] = useState({
    plan_id: '',
    workspace_name: '',
    billing_cycle: 'YEARLY',
    setup_fee_paid: '0',
    maintenance_fee: '10000',
    max_units: '',
    max_buildings: '',
    status: 'ACTIVE',
    expires_at: '',
    grace_days: '7',
    notes: '',
  });

  // Quick Extend + Record Payment Modal
  const [extendOwner, setExtendOwner] = useState(null);
  const [extendSubmitting, setExtendSubmitting] = useState(false);
  const [extendForm, setExtendForm] = useState({
    months: '12',
    record_payment: true,
    amount: '18000',
    payment_method: 'BKASH',
    trx_id: '',
    admin_note: '',
  });

  // Suspend / Activate confirm
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspending, setSuspending] = useState(false);

  // Review Payment Modal
  const [reviewPayment, setReviewPayment] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVE');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Edit Plan Modal
  const [editingPlan, setEditingPlan] = useState(null);
  const [planSubmitting, setPlanSubmitting] = useState(false);
  const [planForm, setPlanForm] = useState({
    name: '',
    tagline: '',
    badge_text: '',
    max_units: '',
    max_buildings: '',
    setup_fee: '0',
    half_yearly_fee: '0',
    yearly_fee: '0',
    is_custom: false,
    is_popular: false,
    is_active: true,
    features_text: '',
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, owRes, payRes, planRes, inqRes] = await Promise.all([
        api.get('/super-admin/overview'),
        api.get('/super-admin/owners'),
        api.get('/super-admin/payments'),
        api.get('/super-admin/plans'),
        api.get('/super-admin/inquiries'),
      ]);
      setOverview(ovRes.data);
      setOwners(owRes.data || []);
      setPayments(payRes.data || []);
      setPlans(planRes.data || []);
      setInquiries(inqRes.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load Super Admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/super-admin/login', { replace: true });
  };

  const applyPlanToOnboard = (planIdStr, billingCycle = onboardForm.billing_cycle) => {
    const plan = plans.find((p) => String(p.id) === String(planIdStr));
    if (!plan) {
      setOnboardForm((prev) => ({ ...prev, plan_id: '' }));
      return;
    }
    const maint =
      billingCycle === 'HALF_YEARLY'
        ? Number(plan.half_yearly_fee || 0)
        : Number(plan.yearly_fee || 0);
    setOnboardForm((prev) => ({
      ...prev,
      plan_id: String(plan.id),
      setup_fee_paid: String(plan.setup_fee || 0),
      maintenance_fee: String(maint),
      max_units: plan.max_units === null ? '' : String(plan.max_units),
      max_buildings: plan.max_buildings === null ? '' : String(plan.max_buildings),
    }));
  };

  const openOnboardFresh = () => {
    const growthPlan = plans.find((p) => p.slug === 'growth') || plans[0];
    setOnboardLead(null);
    setCreatedHandover(null);
    setOnboardForm({
      name: '',
      email: '',
      password: '',
      phone: '',
      workspace_name: '',
      workspace_slug: '',
      slugEdited: false,
      plan_id: growthPlan ? String(growthPlan.id) : '',
      inquiry_id: '',
      billing_cycle: 'YEARLY',
      setup_fee_paid: growthPlan ? String(growthPlan.setup_fee || 0) : '18000',
      maintenance_fee: growthPlan ? String(growthPlan.yearly_fee || 0) : '18000',
      max_units: growthPlan && growthPlan.max_units !== null ? String(growthPlan.max_units) : '',
      max_buildings:
        growthPlan && growthPlan.max_buildings !== null ? String(growthPlan.max_buildings) : '',
      grace_days: '7',
      notes: '',
    });
    setOnboardOpen(true);
  };

  const handleConvertInquiry = (inq) => {
    const matchedPlan =
      plans.find((p) => p.slug === inq.plan_slug) ||
      plans.find((p) => p.slug === 'growth') ||
      plans[0];
    const cycle = inq.billing_cycle === 'HALF_YEARLY' ? 'HALF_YEARLY' : 'YEARLY';
    const maint = matchedPlan
      ? cycle === 'HALF_YEARLY'
        ? matchedPlan.half_yearly_fee
        : matchedPlan.yearly_fee
      : 18000;

    const suggestedWsName = inq.building_name ? String(inq.building_name).trim() : '';
    const suggestedSlug = suggestedWsName
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);

    setOnboardLead(inq);
    setCreatedHandover(null);
    setOnboardForm({
      name: inq.full_name || '',
      email: inq.email || '',
      password: '',
      phone: inq.phone || '',
      workspace_name: suggestedWsName,
      workspace_slug: suggestedSlug,
      slugEdited: false,
      plan_id: matchedPlan ? String(matchedPlan.id) : '',
      inquiry_id: String(inq.id),
      billing_cycle: cycle,
      setup_fee_paid: matchedPlan ? String(matchedPlan.setup_fee || 0) : '18000',
      maintenance_fee: String(maint || 0),
      max_units: matchedPlan && matchedPlan.max_units !== null ? String(matchedPlan.max_units) : '',
      max_buildings:
        matchedPlan && matchedPlan.max_buildings !== null ? String(matchedPlan.max_buildings) : '',
      grace_days: '7',
      notes: [inq.city, inq.estimated_units, inq.notes].filter(Boolean).join(' · '),
    });
    setOnboardOpen(true);
  };

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    setOnboardSubmitting(true);
    try {
      const res = await api.post('/super-admin/owners', {
        name: onboardForm.name,
        email: onboardForm.email,
        password: onboardForm.password,
        phone: onboardForm.phone,
        workspace_name: onboardForm.workspace_name,
        workspace_slug: onboardForm.workspace_slug.trim() || undefined,
        plan_id: onboardForm.plan_id ? Number(onboardForm.plan_id) : null,
        inquiry_id: onboardForm.inquiry_id ? Number(onboardForm.inquiry_id) : null,
        billing_cycle: onboardForm.billing_cycle,
        setup_fee_paid: Number(onboardForm.setup_fee_paid || 0),
        maintenance_fee: Number(onboardForm.maintenance_fee || 0),
        max_units: onboardForm.max_units === '' ? null : Number(onboardForm.max_units),
        max_buildings:
          onboardForm.max_buildings === '' ? null : Number(onboardForm.max_buildings),
        grace_days: Number(onboardForm.grace_days || 7),
        notes: onboardForm.notes,
      });
      const createdLicense = res.data?.license || {};
      const createdOwner = res.data?.owner || {};
      setCreatedHandover({
        workspace_name:
          createdLicense.workspace_name || onboardForm.workspace_name || `${onboardForm.name}'s Workspace`,
        license_id: formatEntityId('license', createdLicense.id || createdOwner.id),
        email: createdOwner.email || onboardForm.email,
        password: onboardForm.password,
        join_code: createdLicense.join_code || '',
        workspace_slug: createdLicense.workspace_slug || onboardForm.workspace_slug || '',
      });
      toast.success('Client workspace created!');
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to create client');
    } finally {
      setOnboardSubmitting(false);
    }
  };

  const openEditModal = (owner) => {
    setEditOwner(owner);
    setEditForm({
      plan_id: owner.plan_id ? String(owner.plan_id) : '',
      workspace_name: owner.workspace_name || `${owner.name}'s Workspace`,
      billing_cycle: owner.billing_cycle || 'YEARLY',
      setup_fee_paid: String(owner.setup_fee_paid ?? 0),
      maintenance_fee: String(owner.maintenance_fee ?? 10000),
      max_units: owner.max_units !== null && owner.max_units !== undefined ? String(owner.max_units) : '',
      max_buildings:
        owner.max_buildings !== null && owner.max_buildings !== undefined
          ? String(owner.max_buildings)
          : '',
      status: owner.license_status || 'ACTIVE',
      expires_at: owner.expires_at ? String(owner.expires_at).slice(0, 10) : '',
      grace_days: String(owner.grace_days ?? 7),
      notes: owner.notes || '',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editOwner) return;
    setEditSubmitting(true);
    try {
      await api.patch(`/super-admin/owners/${editOwner.id}/license`, {
        plan_id: editForm.plan_id ? Number(editForm.plan_id) : null,
        workspace_name: editForm.workspace_name,
        billing_cycle: editForm.billing_cycle,
        setup_fee_paid: Number(editForm.setup_fee_paid || 0),
        maintenance_fee: Number(editForm.maintenance_fee || 0),
        max_units: editForm.max_units === '' ? null : Number(editForm.max_units),
        max_buildings: editForm.max_buildings === '' ? null : Number(editForm.max_buildings),
        status: editForm.status,
        expires_at: editForm.expires_at,
        grace_days: Number(editForm.grace_days || 7),
        notes: editForm.notes,
      });
      toast.success('Workspace license updated');
      setEditOwner(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update license');
    } finally {
      setEditSubmitting(false);
    }
  };

  const openExtendModal = (owner) => {
    setExtendOwner(owner);
    setExtendForm({
      months: owner.billing_cycle === 'HALF_YEARLY' ? '6' : '12',
      record_payment: true,
      amount: String(owner.maintenance_fee || 10000),
      payment_method: 'BKASH',
      trx_id: `ADM-${Date.now().toString().slice(-6)}`,
      admin_note: `Extended by Super Admin`,
    });
  };

  const handleExtendSubmit = async (e) => {
    e.preventDefault();
    if (!extendOwner) return;
    setExtendSubmitting(true);
    try {
      const months = Number(extendForm.months || 12);
      const todayStr = getTodayDhaka();
      const baseStr = extendOwner.expires_at
        ? String(extendOwner.expires_at).slice(0, 10)
        : todayStr;
      const startStr = baseStr > todayStr ? baseStr : todayStr;
      const [sy, sm, sd] = startStr.split('-').map(Number);
      const nextDate = new Date(Date.UTC(sy, sm - 1 + months, sd)).toISOString().slice(0, 10);

      const payload = {
        expires_at: nextDate,
        status: 'ACTIVE',
      };
      if (extendForm.record_payment && Number(extendForm.amount) > 0) {
        payload.record_payment = {
          amount: Number(extendForm.amount),
          billing_cycle: months >= 12 ? 'YEARLY' : 'HALF_YEARLY',
          payment_method: extendForm.payment_method,
          trx_id: extendForm.trx_id.trim() || `ADM-${Date.now().toString().slice(-6)}`,
          admin_note: extendForm.admin_note,
        };
      }

      await api.patch(`/super-admin/owners/${extendOwner.id}/license`, payload);
      toast.success(
        `Extended ${extendOwner.workspace_name || extendOwner.name} to ${nextDate}${
          extendForm.record_payment ? ' & recorded payment' : ''
        }`
      );
      setExtendOwner(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to extend license');
    } finally {
      setExtendSubmitting(false);
    }
  };

  const executeStatusChange = async (owner, nextStatus) => {
    setSuspending(true);
    try {
      await api.patch(`/super-admin/owners/${owner.id}/license`, { status: nextStatus });
      toast.success(
        nextStatus === 'SUSPENDED'
          ? `Suspended ${owner.workspace_name || owner.name}`
          : `Reactivated ${owner.workspace_name || owner.name}`
      );
      setSuspendTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    } finally {
      setSuspending(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewPayment) return;
    setReviewSubmitting(true);
    try {
      await api.patch(`/super-admin/payments/${reviewPayment.id}/review`, {
        action: reviewAction,
        admin_note: reviewNote,
      });
      toast.success(
        reviewAction === 'APPROVE'
          ? 'Payment approved & license extended!'
          : 'Payment rejected'
      );
      setReviewPayment(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to review payment');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const openPlanEditor = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name || '',
      tagline: plan.tagline || '',
      badge_text: plan.badge_text || '',
      max_units: plan.max_units !== null && plan.max_units !== undefined ? String(plan.max_units) : '',
      max_buildings:
        plan.max_buildings !== null && plan.max_buildings !== undefined
          ? String(plan.max_buildings)
          : '',
      setup_fee: String(plan.setup_fee ?? 0),
      half_yearly_fee: String(plan.half_yearly_fee ?? 0),
      yearly_fee: String(plan.yearly_fee ?? 0),
      is_custom: Boolean(plan.is_custom),
      is_popular: Boolean(plan.is_popular),
      is_active: plan.is_active !== false,
      features_text: Array.isArray(plan.features) ? plan.features.join('\n') : '',
    });
  };

  const handlePlanSave = async (e) => {
    e.preventDefault();
    if (!editingPlan) return;
    setPlanSubmitting(true);
    try {
      const features = planForm.features_text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await api.patch(`/super-admin/plans/${editingPlan.id}`, {
        name: planForm.name.trim(),
        tagline: planForm.tagline.trim(),
        badge_text: planForm.badge_text.trim(),
        max_units: planForm.max_units === '' ? null : Number(planForm.max_units),
        max_buildings: planForm.max_buildings === '' ? null : Number(planForm.max_buildings),
        setup_fee: Number(planForm.setup_fee || 0),
        half_yearly_fee: Number(planForm.half_yearly_fee || 0),
        yearly_fee: Number(planForm.yearly_fee || 0),
        is_custom: planForm.is_custom,
        is_popular: planForm.is_popular,
        is_active: planForm.is_active,
        features,
      });
      toast.success(`${planForm.name} plan updated & synced to Landing Page`);
      setEditingPlan(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to save plan');
    } finally {
      setPlanSubmitting(false);
    }
  };

  const handleInquiryStatusChange = async (inq, status) => {
    try {
      await api.patch(`/super-admin/inquiries/${inq.id}`, { status });
      toast.success(`Inquiry ${formatEntityId('inquiry', inq.id)} marked ${status}`);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Failed to update inquiry');
    }
  };

  const filteredOwners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return owners;
    return owners.filter(
      (o) =>
        formatEntityId('license', o.license_id || o.id).toLowerCase().includes(q) ||
        o.name?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.workspace_name?.toLowerCase().includes(q) ||
        o.join_code?.toLowerCase().includes(q) ||
        o.plan_name?.toLowerCase().includes(q)
    );
  }, [owners, search]);

  const ownerTotalPages = Math.max(1, Math.ceil(filteredOwners.length / PAGE_SIZE));
  const pagedOwners = filteredOwners.slice((ownerPage - 1) * PAGE_SIZE, ownerPage * PAGE_SIZE);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus =
        paymentStatusFilter === 'ALL' ||
        String(p.status || '').toUpperCase() === paymentStatusFilter;
      const matchesSearch =
        !q ||
        formatEntityId('renewal', p.id).toLowerCase().includes(q) ||
        p.workspace_name?.toLowerCase().includes(q) ||
        p.owner_name?.toLowerCase().includes(q) ||
        p.owner_email?.toLowerCase().includes(q) ||
        p.trx_id?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [payments, paymentSearch, paymentStatusFilter]);

  const paymentTotalPages = Math.max(1, Math.ceil(filteredPayments.length / PAGE_SIZE));
  const pagedPayments = filteredPayments.slice(
    (paymentPage - 1) * PAGE_SIZE,
    paymentPage * PAGE_SIZE
  );

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return inquiries.filter((inq) => {
      const matchesStatus =
        inquiryStatusFilter === 'ALL' ||
        String(inq.status || '').toUpperCase() === inquiryStatusFilter;
      const matchesSearch =
        !q ||
        formatEntityId('inquiry', inq.id).toLowerCase().includes(q) ||
        inq.full_name?.toLowerCase().includes(q) ||
        inq.phone?.toLowerCase().includes(q) ||
        inq.building_name?.toLowerCase().includes(q) ||
        inq.city?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [inquiries, inquirySearch, inquiryStatusFilter]);

  const inquiryTotalPages = Math.max(1, Math.ceil(filteredInquiries.length / PAGE_SIZE));
  const pagedInquiries = filteredInquiries.slice(
    (inquiryPage - 1) * PAGE_SIZE,
    inquiryPage * PAGE_SIZE
  );

  const pendingPayments = useMemo(
    () => payments.filter((p) => p.status === 'PENDING'),
    [payments]
  );
  const pendingInquiries = useMemo(
    () => inquiries.filter((i) => i.status === 'PENDING'),
    [inquiries]
  );

  const sixMonthChartData = useMemo(() => {
    const raw = Array.isArray(overview?.monthly_revenue) ? overview.monthly_revenue : [];
    const byMonth = new Map();
    raw.forEach((item) => {
      if (item?.month) {
        byMonth.set(String(item.month).slice(0, 7), Number(item.maintenance_revenue || 0));
      }
    });
    const todayStr = getTodayDhaka();
    const [ty, tm] = todayStr.split('-').map(Number);
    const months = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(Date.UTC(ty, tm - 1 - offset, 1));
      const ym = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      months.push({
        month: ym,
        label,
        maintenance_revenue: byMonth.get(ym) || 0,
      });
    }
    return months;
  }, [overview?.monthly_revenue]);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, iconColor: 'text-[#2DD4BF]' },
    {
      id: 'clients',
      label: 'Client Workspaces',
      icon: Building2,
      iconColor: 'text-[#38BDF8]',
      badge: owners.length,
    },
    {
      id: 'renewals',
      label: 'Renewals & Billing',
      icon: Wallet,
      iconColor: 'text-[#34D399]',
      badge: pendingPayments.length > 0 ? pendingPayments.length : null,
      alert: pendingPayments.length > 0,
    },
    {
      id: 'plans',
      label: 'Plans & Pricing',
      icon: Layers,
      iconColor: 'text-[#A78BFA]',
    },
    {
      id: 'leads',
      label: 'Setup Leads',
      icon: Inbox,
      iconColor: 'text-[#FBBF24]',
      badge: pendingInquiries.length > 0 ? pendingInquiries.length : null,
      alert: pendingInquiries.length > 0,
    },
  ];

  const sectionMeta = SECTION_META[activeTab] || SECTION_META.overview;

  const handleSidebarToggle = () => {
    if (window.innerWidth < 768) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-[#F7F8FA]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Executive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#081A15] text-[#B7D0C7] border-r border-white/[0.07] flex flex-col transition-all duration-200 md:static md:translate-x-0 h-full shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'md:w-[70px] w-[240px]' : 'w-[240px]'}`}
      >
        <div
          className={`h-[62px] shrink-0 flex items-center justify-between px-4 border-b border-white/[0.08] ${
            sidebarCollapsed ? 'md:justify-center md:px-2' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('overview');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <HomeBaseIcon size={30} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[15px] font-bold font-display text-white tracking-[-0.02em] leading-tight truncate">
                  HomeBase
                </div>
                <div className="text-[10.5px] text-[#8FB4A8] leading-tight truncate mt-0.5">
                  Platform Control
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#B7D0C7] hover:bg-white/10 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 hb-sidebar-scroll">
          {!sidebarCollapsed && (
            <div className="px-2.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B9387]">
              SAAS ADMINISTRATION
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
                  sidebarCollapsed ? 'md:justify-center md:px-0' : ''
                } ${
                  isActive
                    ? 'bg-[#17CF97]/15 text-white border border-[#17CF97]/25 [&_svg]:text-[#17CF97] font-semibold'
                    : 'text-[#B2CCC3] border border-transparent [&_svg]:text-[#7A9E93] hover:bg-white/[0.06] hover:text-white hover:[&_svg]:text-[#CBE0D9]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 transition-colors" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                      item.alert
                        ? 'bg-rose-500 text-white'
                        : isActive
                        ? 'bg-[#17CF97]/20 text-[#6EE7B7]'
                        : 'bg-white/10 text-[#B7D0C7]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.07] shrink-0">
          <div
            className={`rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 flex ${
              sidebarCollapsed ? 'flex-col items-center gap-2 p-2' : 'items-center gap-2.5'
            }`}
          >
            <div className="h-8 w-8 rounded-full bg-[#17CF97]/20 border border-[#17CF97]/35 text-[#6EE7B7] text-[11px] font-bold flex items-center justify-center shrink-0">
              SA
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                  {user?.name || 'Super Admin'}
                </div>
                <div className="text-[10.5px] text-[#8FB4A8] truncate leading-tight mt-0.5">
                  {user?.email || 'Platform Operator'}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="h-8 w-8 rounded-lg border border-white/10 flex items-center justify-center text-rose-400 hover:text-white hover:bg-rose-500/20 hover:border-rose-400/30 transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Sticky Translucent White Topbar */}
        <header className="h-[62px] shrink-0 sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              title="Toggle sidebar"
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] font-bold font-display text-slate-900 tracking-[-0.015em] leading-tight truncate">
                {sectionMeta.title}
              </h1>
              <p className="text-[11.5px] text-slate-500 leading-tight truncate hidden sm:block mt-0.5">
                {sectionMeta.subtitle}
              </p>
            </div>
          </div>

          <TopbarSearch
            mode="super_admin"
            theme="light"
            superAdminData={{
              owners,
              payments,
              plans,
              inquiries,
              onSwitchTab: (tab) => setActiveTab(tab),
              onOpenOnboard: openOnboardFresh,
              onRefresh: fetchAll,
              onSelectOwner: (owner) => {
                setDetailOwner(owner);
              },
              onSelectRenewal: (payment) => {
                setDetailRenewal(payment);
              },
              onSelectPlan: (plan) => {
                setActiveTab('plans');
                openPlanEditor(plan);
              },
              onSelectInquiry: (inq) => {
                setDetailInquiry(inq);
              },
            }}
          />

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAll}
              className="h-9 gap-1.5 border-[#E5E7EB] text-[#334155] hover:bg-[#F9FAFB]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              size="sm"
              onClick={openOnboardFresh}
              className="h-9 gap-1.5 bg-[#0E2620] hover:bg-[#173B32] text-white"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Client</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* SECTION 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {loading && !overview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <KpiCard
                    label="ACTIVE CLIENTS"
                    value={overview?.active_clients ?? 0}
                    subtitle={`${overview?.suspended_clients ?? 0} suspended · ${overview?.expiring_in_15_days ?? 0} expiring soon`}
                    icon={Users}
                    accent="emerald"
                  />
                  <KpiCard
                    label="TOTAL REVENUE"
                    value={formatMoney(overview?.total_revenue ?? 0)}
                    subtitle={`Setup ${formatMoney(overview?.total_setup_revenue ?? 0)} · Renewals ${formatMoney(overview?.total_maintenance_revenue ?? 0)}`}
                    icon={Wallet}
                    highlight
                  />
                  <KpiCard
                    label="PENDING REVIEWS"
                    value={(overview?.pending_payments_count ?? 0) + (overview?.pending_inquiries_count ?? 0)}
                    subtitle={`${overview?.pending_payments_count ?? 0} renewals · ${overview?.pending_inquiries_count ?? 0} leads`}
                    icon={AlertTriangle}
                    accent="amber"
                    onClick={() =>
                      setActiveTab(
                        (overview?.pending_payments_count ?? 0) > 0 ? 'renewals' : 'leads'
                      )
                    }
                  />
                  <KpiCard
                    label="PLATFORM USAGE"
                    value={`${overview?.platform_buildings ?? 0} Buildings`}
                    subtitle={`${overview?.platform_units ?? 0} Units · ${overview?.platform_tenants ?? 0} Residents`}
                    icon={Building2}
                    accent="blue"
                  />
                </div>
              )}

              {/* Analytics & Plan Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-[15px] font-bold text-[#0F172A]">
                        Revenue Overview
                      </h2>
                      <p className="text-[12px] text-[#475569]">
                        Last 6 months of approved renewal payments
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[12px]">
                      <span className="inline-flex items-center gap-1.5 text-[#334155]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
                        Setup Fees: <strong className="text-[#0F172A] tabular-nums">{formatMoney(overview?.total_setup_revenue ?? 0)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#334155]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#0E2620]" />
                        Renewals: <strong className="text-[#0F766E] tabular-nums">{formatMoney(overview?.total_maintenance_revenue ?? 0)}</strong>
                      </span>
                    </div>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sixMonthChartData} margin={{ top: 20, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5EAEB" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                        />
                        <YAxis
                          tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                          tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                        />
                        <Tooltip
                          formatter={(val) => [formatMoney(val), 'Renewals']}
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.month || ''}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#CBD5E1',
                            borderRadius: '10px',
                            color: '#0F172A',
                          }}
                        />
                        <Bar
                          dataKey="maintenance_revenue"
                          fill="#147A6E"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={44}
                        >
                          <LabelList
                            dataKey="maintenance_revenue"
                            position="top"
                            formatter={(v) => (Number(v) > 0 ? formatMoney(v) : '')}
                            style={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-4">
                  <div>
                    <h2 className="text-[15px] font-bold text-[#0F172A]">Clients by Plan</h2>
                    <p className="text-[12px] text-[#475569]">Active clients on each plan.</p>
                  </div>
                  <div className="space-y-3">
                    {(overview?.plan_breakdown || []).map((pb) => {
                      const pct =
                        overview?.total_clients > 0
                          ? Math.round((pb.count / overview.total_clients) * 100)
                          : 0;
                      return (
                        <div key={pb.plan_name} className="space-y-1">
                          <div className="flex items-center justify-between text-[12.5px]">
                            <span className="font-semibold text-[#0F172A]">{pb.plan_name}</span>
                            <span className="font-mono text-[#334155] tabular-nums">
                              {pb.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0E2620]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Queues: Pending Renewals + New Setup Leads */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-[14.5px] font-bold text-[#0F172A]">
                        Pending Renewals
                      </h3>
                      <p className="text-[11.5px] text-[#475569]">
                        Payments waiting for review.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('renewals')}
                      className="text-[12px] font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
                    >
                      View all <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {pendingPayments.length === 0 ? (
                    <p className="text-[12px] text-[#475569] py-6 text-center bg-[#F9FAFB] rounded-lg">
                      No pending renewals right now.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {pendingPayments.slice(0, 4).map((p) => (
                        <div
                          key={p.id}
                          className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                              {p.workspace_name || p.owner_name}
                            </div>
                            <div className="text-[11.5px] text-[#475569] font-mono">
                              {formatPaymentMethod(p.payment_method)} · {p.trx_id} · {formatMoney(p.amount)}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => {
                              setReviewPayment(p);
                              setReviewAction('APPROVE');
                              setReviewNote('');
                            }}
                            className="h-7 px-2.5 text-[11px] bg-[#0E2620] hover:bg-[#173B32] text-white shrink-0"
                          >
                            Review
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-[14.5px] font-bold text-[#0F172A]">
                        New Setup Leads
                      </h3>
                      <p className="text-[11.5px] text-[#475569]">
                        Recent setup requests from your website.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leads')}
                      className="text-[12px] font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1"
                    >
                      View all <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {pendingInquiries.length === 0 ? (
                    <p className="text-[12px] text-[#475569] py-6 text-center bg-[#F9FAFB] rounded-lg">
                      No new setup leads right now.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {pendingInquiries.slice(0, 4).map((inq) => (
                        <div
                          key={inq.id}
                          className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                              {inq.full_name} ·{' '}
                              <span className="font-normal text-[#475569]">{inq.phone}</span>
                            </div>
                            <div className="text-[11.5px] text-[#475569] truncate">
                              {inq.building_name || 'Property Inquiry'} ·{' '}
                              {formatHumanLabel(inq.plan_slug || 'growth')}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleConvertInquiry(inq)}
                            className="h-7 px-2.5 text-[11px] border-[#0F766E]/40 text-[#0F766E] hover:bg-[#E6F4F2] shrink-0"
                          >
                            Convert
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: CLIENT WORKSPACES */}
          {activeTab === 'clients' && (
            <DataTableShell
              searchValue={search}
              onSearchChange={(val) => {
                setSearch(val);
                setOwnerPage(1);
              }}
              searchPlaceholder="Search by ID, name, email, or plan..."
              columns={[
                { key: 'id', label: 'ID' },
                { key: 'workspace', label: 'WORKSPACE & OWNER' },
                { key: 'plan', label: 'PLAN & USAGE' },
                { key: 'fee', label: 'FEE' },
                { key: 'status', label: 'STATUS & EXPIRY' },
                { key: 'actions', label: 'ACTIONS', align: 'right' },
              ]}
              isEmpty={!loading && pagedOwners.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No clients found</p>
                  <p className="text-[11.5px] text-[#475569] mt-1">
                    Click &quot;+ Add Client&quot; in the topbar to create a new client workspace.
                  </p>
                </div>
              }
              pagination={{
                from: filteredOwners.length === 0 ? 0 : (ownerPage - 1) * PAGE_SIZE + 1,
                to: Math.min(ownerPage * PAGE_SIZE, filteredOwners.length),
                total: filteredOwners.length,
                page: ownerPage,
                totalPages: ownerTotalPages,
                onPageChange: setOwnerPage,
              }}
            >
              {pagedOwners.map((owner) => {
                const isSuspended = owner.effective_status === 'SUSPENDED';
                const planSlug = String(owner.plan_slug || '').toLowerCase();
                const planBadgeCls =
                  PLAN_BADGE_MAP[planSlug] || 'bg-slate-100 text-slate-800 border-slate-200';
                return (
                  <tr key={owner.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {formatEntityId('license', owner.license_id || owner.id)}
                    </td>
                    <td className="px-5 py-3.5 max-w-[280px]">
                      <div className="font-semibold text-[#0F172A] truncate">
                        {owner.workspace_name || `${owner.name}'s Workspace`}
                      </div>
                      <div className="text-[11.5px] text-[#475569] truncate mt-0.5">
                        {owner.name} · {owner.email}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${planBadgeCls}`}
                      >
                        {owner.plan_name || 'Custom'}
                      </span>
                      <div className="text-[11.5px] text-[#475569] tabular-nums mt-1">
                        {owner.unit_count} / {owner.max_units ?? '∞'} units
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(owner.maintenance_fee)} /{' '}
                        {owner.billing_cycle === 'HALF_YEARLY' ? '6 mo' : 'yr'}
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        Setup: {formatMoney(owner.setup_fee_paid)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusBadge status={owner.effective_status} />
                      <div className="text-[11.5px] text-[#475569] tabular-nums mt-1">
                        {owner.expires_at ? formatDate(owner.expires_at) : '—'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-[11px] gap-1 border-[#E5E7EB] text-[#334155]"
                          onClick={() => setDetailOwner(owner)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-[11px] gap-1 border-[#E5E7EB] text-[#334155]"
                          onClick={() => openEditModal(owner)}
                        >
                          <Settings2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={isSuspended ? 'default' : 'outline'}
                          className={
                            isSuspended
                              ? 'h-7 px-2.5 text-[11px] gap-1 bg-[#0E2620] hover:bg-[#173B32] text-white'
                              : 'h-7 px-2.5 text-[11px] gap-1 border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]'
                          }
                          onClick={() =>
                            setSuspendTarget({
                              owner,
                              nextStatus: isSuspended ? 'ACTIVE' : 'SUSPENDED',
                            })
                          }
                        >
                          {isSuspended ? (
                            <>
                              <Play className="h-3.5 w-3.5" /> Activate
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" /> Suspend
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </DataTableShell>
          )}

          {/* SECTION 3: RENEWALS & BILLING */}
          {activeTab === 'renewals' && (
            <DataTableShell
              searchValue={paymentSearch}
              onSearchChange={(val) => {
                setPaymentSearch(val);
                setPaymentPage(1);
              }}
              searchPlaceholder="Search workspace, owner, TrxID..."
              filters={
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPaymentPage(1);
                  }}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              }
              columns={[
                { key: 'id', label: 'RENEWAL ID' },
                { key: 'owner', label: 'OWNER / WORKSPACE' },
                { key: 'amount', label: 'CYCLE & AMOUNT' },
                { key: 'trx', label: 'METHOD & TRXID' },
                { key: 'status', label: 'STATUS' },
                { key: 'date', label: 'SUBMITTED' },
                { key: 'actions', label: 'REVIEW', align: 'right' },
              ]}
              isEmpty={!loading && pagedPayments.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No renewal submissions found</p>
                  <p className="text-[11.5px] text-[#475569] mt-1">
                    Client renewal payments will appear here for review.
                  </p>
                </div>
              }
              pagination={{
                from: filteredPayments.length === 0 ? 0 : (paymentPage - 1) * PAGE_SIZE + 1,
                to: Math.min(paymentPage * PAGE_SIZE, filteredPayments.length),
                total: filteredPayments.length,
                page: paymentPage,
                totalPages: paymentTotalPages,
                onPageChange: setPaymentPage,
              }}
            >
              {pagedPayments.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setDetailRenewal(p)}
                  className="hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                    {formatEntityId('renewal', p.id)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#0F172A]">{p.workspace_name || p.owner_name}</div>
                    <div className="text-[11px] text-[#475569]">{p.owner_email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#0F172A] tabular-nums">
                      {formatMoney(p.amount)}
                    </div>
                    <div className="text-[11px] text-[#475569]">{formatBillingCycle(p.billing_cycle)}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#0F172A]">{formatPaymentMethod(p.payment_method)}</div>
                    <div className="text-[11px] font-mono text-[#475569]">
                      {p.trx_id}
                      {p.sender_phone ? ` · ${p.sender_phone}` : ''}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                    {formatDate(p.created_at)}
                  </td>
                  <td
                    className="px-5 py-3.5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {p.status === 'PENDING' ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          className="h-7 px-2.5 text-[11px] gap-1 bg-[#0E2620] hover:bg-[#173B32] text-white"
                          onClick={() => {
                            setReviewPayment(p);
                            setReviewAction('APPROVE');
                            setReviewNote('');
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-[11px] gap-1 border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]"
                          onClick={() => {
                            setReviewPayment(p);
                            setReviewAction('REJECT');
                            setReviewNote('');
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDetailRenewal(p)}
                        className="text-[11.5px] font-medium text-[#475569] hover:text-[#0F766E]"
                      >
                        {p.admin_note || 'View details'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </DataTableShell>
          )}

          {/* SECTION 4: PLANS & PRICING */}
          {activeTab === 'plans' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-1">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-white p-6 flex flex-col justify-between ${
                    plan.is_popular
                      ? 'border-2 border-[#0F766E] shadow-sm relative'
                      : 'border border-[#E5E7EB]'
                  }`}
                >
                  {plan.is_popular && (
                    <span className="absolute -top-3 right-5 rounded-full bg-[#0E2620] text-white text-[10.5px] font-bold px-3 py-0.5">
                      Most Popular
                    </span>
                  )}
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[18px] font-bold text-[#0F172A]">{plan.name}</h3>
                        <p className="text-[12.5px] text-[#475569] mt-0.5">{plan.tagline}</p>
                      </div>
                      <span className="rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-bold px-2.5 py-0.5 whitespace-nowrap">
                        {plan.badge_text || 'Plan'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-3.5 space-y-1.5 text-[12.5px]">
                      <div className="flex justify-between">
                        <span className="text-[#475569]">One-time Setup</span>
                        <span className="font-bold text-[#0F172A] tabular-nums">
                          {plan.is_custom ? 'Custom' : formatMoney(plan.setup_fee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Half-Yearly</span>
                        <span className="font-bold text-[#0F766E] tabular-nums">
                          {plan.is_custom ? 'Custom' : `${formatMoney(plan.half_yearly_fee)} / 6 mo`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Yearly</span>
                        <span className="font-bold text-[#0F766E] tabular-nums">
                          {plan.is_custom ? 'Custom' : `${formatMoney(plan.yearly_fee)} / yr`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Limits</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">
                          {plan.max_units ?? '∞'} units · {plan.max_buildings ?? '∞'} buildings
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Active Clients</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">
                          {plan.client_count ?? 0}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2 text-[12.5px] text-[#1E293B]">
                      {(plan.features || []).slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{humanizePlanFeature(feat)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openPlanEditor(plan)}
                    className="mt-5 w-full border-[#D4DCDF] text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Plan
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* SECTION 5: SETUP LEADS */}
          {activeTab === 'leads' && (
            <DataTableShell
              searchValue={inquirySearch}
              onSearchChange={(val) => {
                setInquirySearch(val);
                setInquiryPage(1);
              }}
              searchPlaceholder="Search INQ-ID, name, phone, building, city..."
              filters={
                <select
                  value={inquiryStatusFilter}
                  onChange={(e) => {
                    setInquiryStatusFilter(e.target.value);
                    setInquiryPage(1);
                  }}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="CONVERTED">Converted</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              }
              columns={[
                { key: 'id', label: 'INQUIRY ID' },
                { key: 'lead', label: 'CONTACT' },
                { key: 'property', label: 'PROPERTY & CITY' },
                { key: 'plan', label: 'REQUESTED PLAN' },
                { key: 'status', label: 'STATUS' },
                { key: 'date', label: 'SUBMITTED' },
                { key: 'actions', label: 'ACTIONS', align: 'right' },
              ]}
              isEmpty={!loading && pagedInquiries.length === 0}
              emptyState={
                <div className="py-6">
                  <p className="font-semibold text-[#0F172A]">No setup leads found</p>
                  <p className="text-[11.5px] text-[#475569] mt-1">
                    Requests submitted from your website will appear here automatically.
                  </p>
                </div>
              }
              pagination={{
                from: filteredInquiries.length === 0 ? 0 : (inquiryPage - 1) * PAGE_SIZE + 1,
                to: Math.min(inquiryPage * PAGE_SIZE, filteredInquiries.length),
                total: filteredInquiries.length,
                page: inquiryPage,
                totalPages: inquiryTotalPages,
                onPageChange: setInquiryPage,
              }}
            >
              {pagedInquiries.map((inq) => {
                const isConverted = String(inq.status).toUpperCase() === 'CONVERTED';
                const stCls =
                  INQUIRY_STATUS_MAP[String(inq.status).toUpperCase()] || INQUIRY_STATUS_MAP.PENDING;
                const matchedClient = isConverted
                  ? owners.find(
                      (o) =>
                        (inq.email && o.email?.toLowerCase() === inq.email.toLowerCase()) ||
                        (inq.phone && o.phone && o.phone === inq.phone) ||
                        (inq.building_name &&
                          o.workspace_name?.toLowerCase().includes(inq.building_name.toLowerCase()))
                    )
                  : null;
                return (
                  <tr
                    key={inq.id}
                    onClick={() => setDetailInquiry(inq)}
                    className="hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {formatEntityId('inquiry', inq.id)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F172A]">{inq.full_name}</div>
                      <div className="text-[11px] text-[#475569]">
                        {inq.phone}
                        {inq.email ? ` · ${inq.email}` : ''}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#0F172A]">
                        {inq.building_name || '—'}
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        {[inq.city, inq.estimated_units].filter(Boolean).join(' · ') || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-[#0F172A]">
                        {formatHumanLabel(inq.plan_slug || 'growth')}
                      </span>
                      <div className="text-[11px] text-[#475569]">
                        {formatBillingCycle(inq.billing_cycle)}
                      </div>
                    </td>
                    <td
                      className="px-5 py-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isConverted ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <Check className="h-3 w-3" /> Converted
                        </span>
                      ) : (
                        <select
                          value={inq.status}
                          onChange={(e) => handleInquiryStatusChange(inq, e.target.value)}
                          className={`h-7 rounded-full border px-2.5 text-[11px] font-semibold focus:outline-none ${stCls}`}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="CONTACTED">Contacted</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDate(inq.created_at)}
                    </td>
                    <td
                      className="px-5 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!isConverted ? (
                        <Button
                          size="sm"
                          onClick={() => handleConvertInquiry(inq)}
                          className="h-7 px-2.5 text-[11px] gap-1 bg-[#0E2620] hover:bg-[#173B32] text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Convert to Client
                        </Button>
                      ) : matchedClient ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDetailOwner(matchedClient)}
                          className="h-7 px-2.5 text-[11px] gap-1 border-[#0F766E]/40 text-[#0F766E] hover:bg-[#E6F4F2]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Client
                        </Button>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Converted
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </DataTableShell>
          )}
        </main>
      </div>

      {/* Modal 1: Add New Client / Convert Lead to Client */}
      <Dialog
        open={onboardOpen}
        onOpenChange={(open) => {
          setOnboardOpen(open);
          if (!open) {
            setCreatedHandover(null);
            setOnboardLead(null);
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {createdHandover ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-[#0F172A]">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Client Created — Copy Handover Details
                </DialogTitle>
                <DialogDescription>
                  Share these details with the owner to access their workspace.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-[12.5px]">
                <div className="rounded-xl border border-[#E5E7EB] divide-y divide-[#E5EAEB] overflow-hidden">
                  <div className="px-4 py-2.5 flex justify-between bg-white gap-2">
                    <span className="text-[#475569]">Workspace</span>
                    <span className="font-semibold text-[#0F172A]">
                      {createdHandover.workspace_name} ({createdHandover.license_id})
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB] gap-2">
                    <span className="text-[#475569]">Login Email</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {createdHandover.email}
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between bg-white gap-2">
                    <span className="text-[#475569]">Temporary Password</span>
                    <span className="font-mono font-bold text-[#0F172A]">
                      {createdHandover.password}
                    </span>
                  </div>
                  {createdHandover.join_code && (
                    <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB] gap-2">
                      <span className="text-[#475569]">Join Code</span>
                      <span className="font-mono font-bold text-[#0F766E]">
                        {createdHandover.join_code}
                      </span>
                    </div>
                  )}
                  {createdHandover.workspace_slug && (
                    <>
                      <div className="px-4 py-2.5 flex justify-between bg-white gap-2">
                        <span className="text-[#475569] shrink-0">Owner Login URL</span>
                        <span className="font-mono text-[#0F766E] break-all text-right">
                          /w/{createdHandover.workspace_slug}/login
                        </span>
                      </div>
                      <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB] gap-2">
                        <span className="text-[#475569] shrink-0">Resident Signup URL</span>
                        <span className="font-mono text-[#334155] break-all text-right">
                          /w/{createdHandover.workspace_slug}/register
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="gap-1.5"
                  onClick={async () => {
                    const origin = window.location.origin;
                    const loginUrl = createdHandover.workspace_slug
                      ? `${origin}/w/${createdHandover.workspace_slug}/login`
                      : `${origin}/login`;
                    const registerUrl = createdHandover.workspace_slug
                      ? `${origin}/w/${createdHandover.workspace_slug}/register`
                      : '';
                    const msg = [
                      `Welcome to HomeBase! Your workspace "${createdHandover.workspace_name}" (${createdHandover.license_id}) is ready.`,
                      `Owner Login: ${loginUrl}`,
                      `Email: ${createdHandover.email}`,
                      `Temporary Password: ${createdHandover.password}`,
                      createdHandover.join_code ? `Join Code: ${createdHandover.join_code}` : null,
                      registerUrl ? `Resident Registration: ${registerUrl}` : null,
                    ]
                      .filter(Boolean)
                      .join('\n');
                    try {
                      await navigator.clipboard.writeText(msg);
                      toast.success('Handover message copied to clipboard');
                    } catch (_) {
                      toast.error('Could not copy message');
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Handover Message
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setOnboardOpen(false);
                    setCreatedHandover(null);
                    setOnboardLead(null);
                  }}
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white"
                >
                  Done
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>
                  {onboardForm.inquiry_id ? 'Convert Lead to Client' : 'Add New Client'}
                </DialogTitle>
                <DialogDescription>
                  Set up the owner account, plan, and workspace URL.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleOnboardSubmit} className="space-y-3.5">
                {onboardLead && (
                  <div className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3.5 py-2 text-[12px] font-medium text-[#0F766E]">
                    Lead {formatEntityId('inquiry', onboardLead.id)} ·{' '}
                    {onboardLead.building_name || onboardLead.full_name}
                    {[onboardLead.estimated_units, onboardLead.city].filter(Boolean).length > 0 &&
                      ` · ${[onboardLead.estimated_units, onboardLead.city].filter(Boolean).join(', ')}`}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Plan</Label>
                  <Select
                    value={onboardForm.plan_id || 'CUSTOM'}
                    onValueChange={(val) =>
                      applyPlanToOnboard(val === 'CUSTOM' ? '' : val, onboardForm.billing_cycle)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a plan" />
                    </SelectTrigger>
                    <SelectContent>
                      {plans.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name} ({p.max_units ?? '∞'} units · {p.max_buildings ?? '∞'} buildings)
                        </SelectItem>
                      ))}
                      <SelectItem value="CUSTOM">Custom Override</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Owner Full Name *</Label>
                    <Input
                      required
                      value={onboardForm.name}
                      onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                      placeholder="e.g. Md. Rafiqul Islam"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input
                      value={onboardForm.phone}
                      onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                      placeholder="017XXXXXXXX"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Login Email *</Label>
                    <Input
                      type="email"
                      required
                      value={onboardForm.email}
                      onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                      placeholder="owner@example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label>Temporary Password *</Label>
                      <button
                        type="button"
                        onClick={() =>
                          setOnboardForm((prev) => ({ ...prev, password: generateTempPassword() }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline"
                      >
                        <KeyRound className="h-3 w-3" />
                        Generate
                      </button>
                    </div>
                    <Input
                      type="password"
                      required
                      minLength={8}
                      value={onboardForm.password}
                      onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                      placeholder="At least 8 characters"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Workspace Name</Label>
                    <Input
                      value={onboardForm.workspace_name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        const autoSlug = nextName
                          .toLowerCase()
                          .replace(/['’]/g, '')
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '')
                          .slice(0, 48);
                        setOnboardForm((prev) => ({
                          ...prev,
                          workspace_name: nextName,
                          workspace_slug: prev.slugEdited ? prev.workspace_slug : autoSlug,
                        }));
                      }}
                      placeholder="e.g. Swapnil Heights"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Workspace URL Slug</Label>
                    <Input
                      value={onboardForm.workspace_slug}
                      onChange={(e) =>
                        setOnboardForm({
                          ...onboardForm,
                          workspace_slug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, '')
                            .slice(0, 48),
                          slugEdited: true,
                        })
                      }
                      placeholder="e.g. swapnil-heights"
                      className="font-mono text-xs"
                    />
                    <p className="text-[11px] text-[#475569] font-mono break-all">
                      URL: /w/{onboardForm.workspace_slug || 'auto-generated'}/register
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Billing Cycle</Label>
                    <Select
                      value={onboardForm.billing_cycle}
                      onValueChange={(v) => {
                        setOnboardForm((prev) => ({ ...prev, billing_cycle: v }));
                        if (onboardForm.plan_id) {
                          applyPlanToOnboard(onboardForm.plan_id, v);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="YEARLY">Yearly (12 Months)</SelectItem>
                        <SelectItem value="HALF_YEARLY">Half-Yearly (6 Months)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Grace Period (Days)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={90}
                      value={onboardForm.grace_days}
                      onChange={(e) => setOnboardForm({ ...onboardForm, grace_days: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Max Units</Label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="Unlimited"
                      value={onboardForm.max_units}
                      onChange={(e) => setOnboardForm({ ...onboardForm, max_units: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Buildings</Label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="Unlimited"
                      value={onboardForm.max_buildings}
                      onChange={(e) =>
                        setOnboardForm({ ...onboardForm, max_buildings: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Setup Fee Paid (BDT)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={onboardForm.setup_fee_paid}
                      onChange={(e) =>
                        setOnboardForm({ ...onboardForm, setup_fee_paid: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Maintenance Fee (BDT)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={onboardForm.maintenance_fee}
                      onChange={(e) =>
                        setOnboardForm({ ...onboardForm, maintenance_fee: e.target.value })
                      }
                    />
                  </div>
                </div>

                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => setOnboardOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={onboardSubmitting}
                    className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
                  >
                    {onboardSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {onboardForm.inquiry_id ? 'Create Client' : 'Create Client & License'}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal 2: Client / License Details Modal */}
      <Dialog open={!!detailOwner} onOpenChange={(open) => !open && setDetailOwner(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <span>{detailOwner?.workspace_name || detailOwner?.name}</span>
              {detailOwner && (
                <span className="font-mono text-[11px] bg-[#E6F4F2] text-[#0F766E] px-2 py-0.5 rounded">
                  {formatEntityId('license', detailOwner.license_id || detailOwner.id)}
                </span>
              )}
              {detailOwner && <StatusBadge status={detailOwner.effective_status} />}
            </DialogTitle>
            <DialogDescription>
              {detailOwner?.name} · {detailOwner?.email}
              {detailOwner?.phone ? ` · ${detailOwner.phone}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detailOwner && (
            <div className="space-y-4 text-[12.5px]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3 text-center">
                  <div className="text-[18px] font-bold text-[#0F172A] tabular-nums">
                    {detailOwner.building_count}
                  </div>
                  <div className="text-[11px] text-[#475569]">Buildings</div>
                </div>
                <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3 text-center">
                  <div className="text-[18px] font-bold text-[#0F172A] tabular-nums">
                    {detailOwner.unit_count}
                  </div>
                  <div className="text-[11px] text-[#475569]">Units</div>
                </div>
                <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3 text-center">
                  <div className="text-[18px] font-bold text-[#0F172A] tabular-nums">
                    {detailOwner.tenant_count ?? 0}
                  </div>
                  <div className="text-[11px] text-[#475569]">Residents</div>
                </div>
                <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3 text-center">
                  <div className="text-[18px] font-bold text-[#0F172A] tabular-nums">
                    {detailOwner.staff_count ?? 0}
                  </div>
                  <div className="text-[11px] text-[#475569]">Staff</div>
                </div>
              </div>

              <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5EAEB] overflow-hidden">
                <div className="px-4 py-2.5 flex justify-between bg-white">
                  <span className="text-[#475569]">Plan &amp; Billing Cycle</span>
                  <span className="font-semibold text-[#0F172A]">
                    {detailOwner.plan_name || 'Custom'} · {formatBillingCycle(detailOwner.billing_cycle)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                  <span className="text-[#475569]">Setup &amp; Maintenance Fees</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    Setup {formatMoney(detailOwner.setup_fee_paid)} · {formatMoney(detailOwner.maintenance_fee)} /{' '}
                    {detailOwner.billing_cycle === 'HALF_YEARLY' ? '6 mo' : 'yr'}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-white">
                  <span className="text-[#475569]">Capacity Limits</span>
                  <span className="font-semibold text-[#0F172A]">
                    {detailOwner.max_units ?? '∞'} units · {detailOwner.max_buildings ?? '∞'} buildings
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                  <span className="text-[#475569]">Expiry Date</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {detailOwner.expires_at ? formatDate(detailOwner.expires_at) : '—'}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-white">
                  <span className="text-[#475569]">Join Code</span>
                  <span className="font-mono font-bold text-[#0F766E]">
                    {detailOwner.join_code || '—'}
                  </span>
                </div>
                {detailOwner.workspace_slug && (
                  <>
                    <div className="px-4 py-2.5 flex justify-between items-center bg-[#F9FAFB] gap-2">
                      <span className="text-[#475569]">Workspace Slug</span>
                      <span className="font-mono font-semibold text-[#0F172A]">
                        {detailOwner.workspace_slug}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between items-center bg-white gap-2">
                      <span className="text-[#475569]">Resident Signup URL</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = `${window.location.origin}/w/${detailOwner.workspace_slug}/register`;
                          try {
                            await navigator.clipboard.writeText(url);
                            toast.success(`Copied /w/${detailOwner.workspace_slug}/register`);
                          } catch (_) {
                            toast.error('Could not copy URL');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-[#0F766E] hover:underline truncate max-w-[260px]"
                        title="Click to copy Resident Signup URL"
                      >
                        <Copy className="h-3 w-3 shrink-0" />
                        /w/{detailOwner.workspace_slug}/register
                      </button>
                    </div>
                    <div className="px-4 py-2.5 flex justify-between items-center bg-[#F9FAFB] gap-2">
                      <span className="text-[#475569]">Workspace Login URL</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = `${window.location.origin}/w/${detailOwner.workspace_slug}/login`;
                          try {
                            await navigator.clipboard.writeText(url);
                            toast.success(`Copied /w/${detailOwner.workspace_slug}/login`);
                          } catch (_) {
                            toast.error('Could not copy URL');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-[#334155] hover:text-[#0F766E] hover:underline truncate max-w-[260px]"
                        title="Click to copy Workspace Login URL"
                      >
                        <Copy className="h-3 w-3 shrink-0" />
                        /w/{detailOwner.workspace_slug}/login
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2 pt-2">
            {detailOwner && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const target = detailOwner;
                    const isSusp = target.effective_status === 'SUSPENDED';
                    setDetailOwner(null);
                    setSuspendTarget({
                      owner: target,
                      nextStatus: isSusp ? 'ACTIVE' : 'SUSPENDED',
                    });
                  }}
                  className={
                    detailOwner.effective_status === 'SUSPENDED'
                      ? 'border-[#0F766E]/40 text-[#0F766E] hover:bg-[#E6F4F2]'
                      : 'border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]'
                  }
                >
                  {detailOwner.effective_status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const target = detailOwner;
                    setDetailOwner(null);
                    openExtendModal(target);
                  }}
                  className="gap-1.5"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#0F766E]" />
                  Extend {detailOwner.billing_cycle === 'HALF_YEARLY' ? '+6M' : '+1Y'}
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const target = detailOwner;
                    setDetailOwner(null);
                    openEditModal(target);
                  }}
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white"
                >
                  Edit License
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal 2B: Renewal Details Modal */}
      <Dialog open={!!detailRenewal} onOpenChange={(open) => !open && setDetailRenewal(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>Renewal {detailRenewal ? formatEntityId('renewal', detailRenewal.id) : ''}</span>
              {detailRenewal && <StatusBadge status={detailRenewal.status} />}
            </DialogTitle>
            <DialogDescription>
              {detailRenewal?.workspace_name || detailRenewal?.owner_name}
              {detailRenewal?.owner_email ? ` · ${detailRenewal.owner_email}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detailRenewal && (
            <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5EAEB] overflow-hidden text-[12.5px]">
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">Billing Cycle</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatBillingCycle(detailRenewal.billing_cycle)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">Amount</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(detailRenewal.amount)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">Payment Method</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatPaymentMethod(detailRenewal.payment_method)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">TrxID / Reference</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {detailRenewal.trx_id || '—'}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">Sender Phone</span>
                <span className="font-medium text-[#0F172A]">
                  {detailRenewal.sender_phone || '—'}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">Submitted Date</span>
                <span className="font-medium text-[#0F172A]">
                  {formatDate(detailRenewal.created_at)}
                </span>
              </div>
              {detailRenewal.admin_note && (
                <div className="px-4 py-2.5 flex justify-between bg-white gap-3">
                  <span className="text-[#475569] shrink-0">Review Note</span>
                  <span className="text-[#0F172A] text-right">{detailRenewal.admin_note}</span>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDetailRenewal(null)}>
              Close
            </Button>
            {detailRenewal?.status === 'PENDING' && (
              <>
                <Button
                  variant="outline"
                  className="border-[#FECACA] text-[#D63333] hover:bg-[#FEF2F2]"
                  onClick={() => {
                    const target = detailRenewal;
                    setDetailRenewal(null);
                    setReviewPayment(target);
                    setReviewAction('REJECT');
                    setReviewNote('');
                  }}
                >
                  Reject
                </Button>
                <Button
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white"
                  onClick={() => {
                    const target = detailRenewal;
                    setDetailRenewal(null);
                    setReviewPayment(target);
                    setReviewAction('APPROVE');
                    setReviewNote('');
                  }}
                >
                  Approve
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal 2C: Setup Lead Details Modal */}
      <Dialog open={!!detailInquiry} onOpenChange={(open) => !open && setDetailInquiry(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>Lead {detailInquiry ? formatEntityId('inquiry', detailInquiry.id) : ''}</span>
              {detailInquiry && <StatusBadge status={detailInquiry.status} />}
            </DialogTitle>
            <DialogDescription>
              {detailInquiry?.full_name} · {detailInquiry?.phone}
            </DialogDescription>
          </DialogHeader>
          {detailInquiry && (
            <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5EAEB] overflow-hidden text-[12.5px]">
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">Email</span>
                <span className="font-medium text-[#0F172A]">{detailInquiry.email || '—'}</span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">Building Name</span>
                <span className="font-semibold text-[#0F172A]">
                  {detailInquiry.building_name || '—'}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">City</span>
                <span className="font-medium text-[#0F172A]">{detailInquiry.city || '—'}</span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">Units / Buildings</span>
                <span className="font-medium text-[#0F172A]">
                  {detailInquiry.estimated_units || '—'}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-white">
                <span className="text-[#475569]">Requested Plan</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatHumanLabel(detailInquiry.plan_slug || 'growth')} ·{' '}
                  {formatBillingCycle(detailInquiry.billing_cycle)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-[#F9FAFB]">
                <span className="text-[#475569]">Submitted Date</span>
                <span className="font-medium text-[#0F172A]">
                  {formatDate(detailInquiry.created_at)}
                </span>
              </div>
              {detailInquiry.notes && (
                <div className="px-4 py-2.5 flex justify-between bg-white gap-3">
                  <span className="text-[#475569] shrink-0">Notes</span>
                  <span className="text-[#0F172A] text-right">{detailInquiry.notes}</span>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDetailInquiry(null)}>
              Close
            </Button>
            {detailInquiry && detailInquiry.status !== 'CONVERTED' && (
              <Button
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
                onClick={() => {
                  const target = detailInquiry;
                  setDetailInquiry(null);
                  handleConvertInquiry(target);
                }}
              >
                Convert to Client
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal 3: Edit License */}
      <Dialog open={!!editOwner} onOpenChange={(open) => !open && setEditOwner(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Workspace License</DialogTitle>
            <DialogDescription>
              {editOwner?.name} ({editOwner?.email})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Plan Tier</Label>
                <Select
                  value={editForm.plan_id || 'CUSTOM'}
                  onValueChange={(v) => setEditForm({ ...editForm, plan_id: v === 'CUSTOM' ? '' : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="CUSTOM">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Workspace Name</Label>
                <Input
                  required
                  value={editForm.workspace_name}
                  onChange={(e) => setEditForm({ ...editForm, workspace_name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(v) => setEditForm({ ...editForm, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="GRACE">Grace</SelectItem>
                    <SelectItem value="READ_ONLY">Read-Only</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Expires At</Label>
                <Input
                  type="date"
                  required
                  value={editForm.expires_at}
                  onChange={(e) => setEditForm({ ...editForm, expires_at: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Max Units</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={editForm.max_units}
                  onChange={(e) => setEditForm({ ...editForm, max_units: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Bldgs</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={editForm.max_buildings}
                  onChange={(e) => setEditForm({ ...editForm, max_buildings: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Grace Days</Label>
                <Input
                  type="number"
                  min={0}
                  max={90}
                  value={editForm.grace_days}
                  onChange={(e) => setEditForm({ ...editForm, grace_days: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Cycle</Label>
                <Select
                  value={editForm.billing_cycle}
                  onValueChange={(v) => setEditForm({ ...editForm, billing_cycle: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YEARLY">Yearly (12 mo)</SelectItem>
                    <SelectItem value="HALF_YEARLY">Half-Yearly (6 mo)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Setup Paid</Label>
                <Input
                  type="number"
                  min={0}
                  value={editForm.setup_fee_paid}
                  onChange={(e) => setEditForm({ ...editForm, setup_fee_paid: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Maint. Fee</Label>
                <Input
                  type="number"
                  min={0}
                  value={editForm.maintenance_fee}
                  onChange={(e) => setEditForm({ ...editForm, maintenance_fee: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditOwner(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={editSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {editSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save License
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 4: Extend License + Optional Payment Record */}
      <Dialog open={!!extendOwner} onOpenChange={(open) => !open && setExtendOwner(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Extend License &amp; Record Payment</DialogTitle>
            <DialogDescription>
              {extendOwner?.workspace_name || extendOwner?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleExtendSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Extension Duration</Label>
              <Select
                value={extendForm.months}
                onValueChange={(v) => setExtendForm({ ...extendForm, months: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">+6 Months (Half-Yearly)</SelectItem>
                  <SelectItem value="12">+1 Year (12 Months)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
              <div>
                <div className="text-[12.5px] font-semibold text-[#0F172A]">
                  Record approved payment in revenue
                </div>
                <div className="text-[11px] text-[#475569]">
                  Uncheck for complimentary / grace extensions
                </div>
              </div>
              <Switch
                checked={extendForm.record_payment}
                onCheckedChange={(val) => setExtendForm({ ...extendForm, record_payment: val })}
              />
            </div>

            {extendForm.record_payment && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">Amount (BDT)</Label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={extendForm.amount}
                    onChange={(e) => setExtendForm({ ...extendForm, amount: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Method</Label>
                  <Select
                    value={extendForm.payment_method}
                    onValueChange={(v) => setExtendForm({ ...extendForm, payment_method: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BKASH">bKash</SelectItem>
                      <SelectItem value="NAGAD">Nagad</SelectItem>
                      <SelectItem value="BANK">Bank</SelectItem>
                      <SelectItem value="CASH">Cash</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">TrxID / Ref</Label>
                  <Input
                    required
                    value={extendForm.trx_id}
                    onChange={(e) => setExtendForm({ ...extendForm, trx_id: e.target.value })}
                  />
                </div>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setExtendOwner(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={extendSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {extendSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Extension
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 5: Review Renewal Payment */}
      <Dialog open={!!reviewPayment} onOpenChange={(open) => !open && setReviewPayment(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'APPROVE' ? 'Approve Maintenance Renewal' : 'Reject Renewal Submission'}
            </DialogTitle>
            <DialogDescription>
              {reviewPayment?.workspace_name || reviewPayment?.owner_name} ·{' '}
              {formatMoney(reviewPayment?.amount || 0)} via {reviewPayment?.payment_method} (TrxID:{' '}
              {reviewPayment?.trx_id})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Admin Note {reviewAction === 'REJECT' ? '(Recommended)' : '(Optional)'}</Label>
              <Input
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewAction === 'APPROVE'
                    ? 'e.g. Verified in bKash merchant account'
                    : 'e.g. TrxID not found or amount mismatch'
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewPayment(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reviewSubmitting}
                className={
                  reviewAction === 'APPROVE'
                    ? 'bg-[#0E2620] hover:bg-[#173B32] text-white gap-2'
                    : 'bg-[#D63333] hover:bg-[#B91C1C] text-white gap-2'
                }
              >
                {reviewSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {reviewAction === 'APPROVE' ? 'Approve & Extend' : 'Reject Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 6: Edit Plan */}
      <Dialog open={!!editingPlan} onOpenChange={(open) => !open && setEditingPlan(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Plan: {editingPlan?.name}</DialogTitle>
            <DialogDescription>
              Changes update the public Landing Page pricing cards immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePlanSave} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Plan Name *</Label>
                <Input
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Badge Text</Label>
                <Input
                  value={planForm.badge_text}
                  onChange={(e) => setPlanForm({ ...planForm, badge_text: e.target.value })}
                  placeholder="e.g. Up to 50 units"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Tagline</Label>
              <Input
                value={planForm.tagline}
                onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs">Max Units</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="∞"
                  value={planForm.max_units}
                  onChange={(e) => setPlanForm({ ...planForm, max_units: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Max Bldgs</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="∞"
                  value={planForm.max_buildings}
                  onChange={(e) => setPlanForm({ ...planForm, max_buildings: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Setup (৳)</Label>
                <Input
                  type="number"
                  min={0}
                  disabled={planForm.is_custom}
                  value={planForm.setup_fee}
                  onChange={(e) => setPlanForm({ ...planForm, setup_fee: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Half-Yearly Fee (6 mo, ৳)</Label>
                <Input
                  type="number"
                  min={0}
                  disabled={planForm.is_custom}
                  value={planForm.half_yearly_fee}
                  onChange={(e) => setPlanForm({ ...planForm, half_yearly_fee: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Yearly Fee (12 mo, ৳)</Label>
                <Input
                  type="number"
                  min={0}
                  disabled={planForm.is_custom}
                  value={planForm.yearly_fee}
                  onChange={(e) => setPlanForm({ ...planForm, yearly_fee: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-[#334155]">
                <Switch
                  checked={planForm.is_popular}
                  onCheckedChange={(v) => setPlanForm({ ...planForm, is_popular: v })}
                />
                Most Popular Badge
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#334155]">
                <Switch
                  checked={planForm.is_custom}
                  onCheckedChange={(v) => setPlanForm({ ...planForm, is_custom: v })}
                />
                Custom Pricing
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#334155]">
                <Switch
                  checked={planForm.is_active}
                  onCheckedChange={(v) => setPlanForm({ ...planForm, is_active: v })}
                />
                Active on Landing Page
              </label>
            </div>

            <div className="space-y-1.5">
              <Label>Features List (one per line)</Label>
              <Textarea
                rows={5}
                value={planForm.features_text}
                onChange={(e) => setPlanForm({ ...planForm, features_text: e.target.value })}
                className="text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingPlan(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={planSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {planSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save &amp; Sync Plan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AlertDialog: Suspend / Activate */}
      <AlertDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {suspendTarget?.nextStatus === 'SUSPENDED'
                ? 'Suspend client workspace?'
                : 'Reactivate client workspace?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {suspendTarget?.nextStatus === 'SUSPENDED'
                ? `Suspending "${suspendTarget?.owner?.workspace_name || suspendTarget?.owner?.name}" will immediately block logins and API writes until reactivated.`
                : `Reactivating "${suspendTarget?.owner?.workspace_name || suspendTarget?.owner?.name}" will restore full workspace access.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={suspending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={suspending}
              onClick={() => executeStatusChange(suspendTarget.owner, suspendTarget.nextStatus)}
              className={
                suspendTarget?.nextStatus === 'SUSPENDED'
                  ? 'bg-[#D63333] hover:bg-[#B91C1C] text-white'
                  : 'bg-[#0E2620] hover:bg-[#173B32] text-white'
              }
            >
              {suspending
                ? 'Updating...'
                : suspendTarget?.nextStatus === 'SUSPENDED'
                ? 'Suspend workspace'
                : 'Activate workspace'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
