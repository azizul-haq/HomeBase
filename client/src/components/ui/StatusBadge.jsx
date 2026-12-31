import React from 'react';
import { cn } from '@/lib/utils';

const STATUS_VARIANTS = {
  emerald: {
    pill: 'bg-emerald-50/90 text-emerald-800 border-emerald-200/80',
    dot: 'bg-emerald-500',
  },
  blue: {
    pill: 'bg-sky-50/90 text-sky-800 border-sky-200/80',
    dot: 'bg-sky-500',
  },
  sky: {
    pill: 'bg-sky-50/90 text-sky-800 border-sky-200/80',
    dot: 'bg-sky-500',
  },
  amber: {
    pill: 'bg-amber-50/90 text-amber-800 border-amber-200/80',
    dot: 'bg-amber-500',
  },
  red: {
    pill: 'bg-rose-50/90 text-rose-800 border-rose-200/80',
    dot: 'bg-rose-500',
  },
  rose: {
    pill: 'bg-rose-50/90 text-rose-800 border-rose-200/80',
    dot: 'bg-rose-500',
  },
  purple: {
    pill: 'bg-violet-50/90 text-violet-800 border-violet-200/80',
    dot: 'bg-violet-500',
  },
  violet: {
    pill: 'bg-violet-50/90 text-violet-800 border-violet-200/80',
    dot: 'bg-violet-500',
  },
  teal: {
    pill: 'bg-teal-50/90 text-teal-800 border-teal-200/80',
    dot: 'bg-teal-500',
  },
  slate: {
    pill: 'bg-slate-100/90 text-slate-700 border-slate-200/80',
    dot: 'bg-slate-400',
  },
};

const STATUS_MAP = {
  ACTIVE: 'emerald',
  PAID: 'emerald',
  OCCUPIED: 'emerald',
  CLEARED: 'emerald',
  RESOLVED: 'emerald',
  APPROVED: 'emerald',
  NID_VERIFIED: 'emerald',
  VERIFIED: 'emerald',
  OWNER: 'emerald',

  VACANT: 'blue',
  ASSIGNED: 'blue',
  MANAGER: 'blue',
  NORMAL: 'blue',
  MEDIUM: 'blue',
  IN_REVIEW: 'blue',

  PENDING: 'amber',
  GRACE: 'amber',
  READ_ONLY: 'amber',
  PARTIAL: 'amber',
  NOTICE_GIVEN: 'amber',
  IN_PROGRESS: 'amber',
  PENDING_KYC: 'amber',
  HIGH: 'amber',

  UNPAID: 'red',
  OVERDUE: 'red',
  EMERGENCY: 'red',
  URGENT: 'red',
  REJECTED: 'red',
  SUSPENDED: 'red',
  VOID: 'red',
  VOIDED: 'red',

  MAINTENANCE: 'purple',

  FORMER: 'slate',
  CANCELLED: 'slate',
  DRAFT: 'slate',
  EXPIRED: 'slate',
  TERMINATED: 'slate',
  INACTIVE: 'slate',
};

const LABEL_OVERRIDES = {
  NID_VERIFIED: 'NID Verified',
  PENDING_KYC: 'Pending KYC',
  NOTICE_GIVEN: 'Notice Given',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'Under Review',
  READ_ONLY: 'Read-Only',
  URGENT: 'Emergency',
  MEDIUM: 'Normal',
  ADVANCE_ADJUST: 'Advance Adjusted',
  ONLINE_MOCK: 'Online Payment',
};

function formatStatusLabel(status) {
  if (!status) return '';
  const key = String(status).trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key];
  return String(status)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Semantic status pill with hairline border and subtle status indicator dot.
 */
export function StatusBadge({ status, label, variant, className }) {
  const normalized = String(status || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const resolvedVariant = variant || STATUS_MAP[normalized] || 'slate';
  const style = STATUS_VARIANTS[resolvedVariant] || STATUS_VARIANTS.slate;
  const displayLabel = label ?? formatStatusLabel(status);

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        style.pill,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', style.dot)} aria-hidden="true" />
      {displayLabel}
    </span>
  );
}

export default StatusBadge;
