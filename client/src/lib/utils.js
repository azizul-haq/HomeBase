import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function getTodayDhaka(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function formatDate(date) {
  if (!date) return '-';
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    const [year, month, day] = date.trim().split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
  }
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).format(d);
}

export function formatDateTimeDhaka(date) {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Dhaka',
  }).format(d);
}

export function formatMoney(amount) {
  const num = Number(amount);
  if (isNaN(num)) return '৳0';
  return `৳${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBillingMonth(val) {
  if (!val) return '—';
  const raw = String(val).trim();
  const plainMatch = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (plainMatch) {
    const year = Number(plainMatch[1]);
    const month = Number(plainMatch[2]);
    if (month >= 1 && month <= 12) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(year, month - 1, 15)));
    }
  }
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw.slice(0, 7) || '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).format(d);
}

export function getDocumentUrl(url) {
  if (!url) return '';
  const raw = String(url).trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('blob:')) {
    return raw;
  }
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (apiBase) {
    const origin = apiBase.replace(/\/api\/v1\/?$/, '');
    return `${origin}${raw}`;
  }
  return raw;
}

const ENTITY_PREFIX_MAP = {
  building: { prefix: 'BLD', pad: 3 },
  floor: { prefix: 'FLR', pad: 3 },
  unit: { prefix: 'UNT', pad: 4 },
  tenant: { prefix: 'TEN', pad: 4 },
  agreement: { prefix: 'AGR', pad: 4 },
  meter: { prefix: 'MTR', pad: 4 },
  maintenance: { prefix: 'MNT', pad: 4 },
  complaint: { prefix: 'CMP', pad: 4 },
  notice: { prefix: 'NTC', pad: 4 },
  mechanic: { prefix: 'MEC', pad: 3 },
  expense: { prefix: 'EXP', pad: 4 },
  staff: { prefix: 'STF', pad: 3 },
  user: { prefix: 'USR', pad: 3 },
  license: { prefix: 'LIC', pad: 3 },
  renewal: { prefix: 'RNW', pad: 4 },
  inquiry: { prefix: 'INQ', pad: 4 },
  log: { prefix: 'LOG', pad: 4 },
};

const ACTIVITY_ENTITY_TYPE_MAP = {
  buildings: 'building',
  building: 'building',
  floors: 'floor',
  floor: 'floor',
  units: 'unit',
  unit: 'unit',
  tenants: 'tenant',
  tenant: 'tenant',
  agreements: 'agreement',
  agreement: 'agreement',
  meter_readings: 'meter',
  meter_reading: 'meter',
  maintenance_requests: 'maintenance',
  maintenance: 'maintenance',
  complaints: 'complaint',
  complaint: 'complaint',
  notices: 'notice',
  notice: 'notice',
  mechanics: 'mechanic',
  mechanic: 'mechanic',
  expenses: 'expense',
  expense: 'expense',
  users: 'staff',
  staff: 'staff',
  owner_licenses: 'license',
  licenses: 'license',
  license: 'license',
  maintenance_payments: 'renewal',
  renewals: 'renewal',
};

export function formatEntityId(type, id) {
  if (id === null || id === undefined || id === '') return '—';
  const cfg = ENTITY_PREFIX_MAP[String(type || '').toLowerCase()];
  if (!cfg) return `#${id}`;
  return `${cfg.prefix}-${String(id).padStart(cfg.pad, '0')}`;
}

export function formatActivityEntityId(entity, entityId) {
  if (entityId === null || entityId === undefined || entityId === '') return '';
  const mappedType = ACTIVITY_ENTITY_TYPE_MAP[String(entity || '').toLowerCase()];
  if (!mappedType) return `#${entityId}`;
  return formatEntityId(mappedType, entityId);
}

const PAYMENT_METHOD_LABELS = {
  CASH: 'Cash',
  BANK: 'Bank Transfer',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CHEQUE: 'Cheque',
  ONLINE_MOCK: 'Online Payment',
  ADVANCE_ADJUST: 'Advance Adjusted',
  SECURITY_ADJUST: 'Security Deposit Adjusted',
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
