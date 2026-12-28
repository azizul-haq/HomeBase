import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(date) {
  if (!date) return '-';
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMoney(amount) {
  const num = Number(amount);
  if (isNaN(num)) return '৳0';
  return `৳${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

const PAYMENT_METHOD_LABELS = {
  CASH: 'Cash',
  BANK: 'Bank Transfer',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CHEQUE: 'Cheque',
  ONLINE_MOCK: 'Online Payment',
  ADVANCE_ADJUST: 'Advance Adjusted',
};

const HUMAN_LABELS = {
  ...PAYMENT_METHOD_LABELS,
  URGENT: 'Emergency',
  EMERGENCY: 'Emergency',
  MEDIUM: 'Normal',
  NORMAL: 'Normal',
  HIGH: 'High',
  LOW: 'Low',
  IN_REVIEW: 'Under Review',
  IN_PROGRESS: 'In Progress',
  NID_VERIFIED: 'NID Verified',
  PENDING_KYC: 'Pending KYC',
  NOTICE_GIVEN: 'Notice Given',
  MAKE_READY: 'Make Ready',
};

export function formatPaymentMethod(method) {
  if (!method) return '—';
  const key = String(method).trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (PAYMENT_METHOD_LABELS[key]) return PAYMENT_METHOD_LABELS[key];
  return formatHumanLabel(method);
}

export function formatHumanLabel(value) {
  if (!value) return '—';
  const key = String(value).trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (HUMAN_LABELS[key]) return HUMAN_LABELS[key];
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getDefaultRouteForUser(user) {
  if (!user) return '/login';
  if (user.role === 'SUPER_ADMIN') return '/super-admin';
  if (user.role === 'TENANT') {
    return user.tenant_status !== 'ACTIVE' ? '/portal/onboarding' : '/portal/dashboard';
  }
  if (user.role === 'MANAGER') {
    const perms = Array.isArray(user.permissions) ? user.permissions : [];
    if (perms.includes('report.view')) return '/dashboard';
    const priorityRoutes = [
      ['maintenance.manage', '/operations/maintenance'],
      ['meter.enter', '/billing/meter-readings'],
      ['payment.collect', '/billing/payments'],
      ['building.manage', '/buildings'],
      ['tenant.manage', '/tenants'],
      ['complaint.manage', '/operations/complaints'],
      ['notice.manage', '/operations/notices'],
      ['invoice.manage', '/billing/invoices'],
      ['unit.manage', '/units'],
      ['agreement.manage', '/agreements'],
      ['expense.manage', '/expenses'],
    ];
    for (const [code, route] of priorityRoutes) {
      if (perms.includes(code)) return route;
    }
  }
  return '/dashboard';
}
