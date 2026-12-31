import React from 'react';
import { cn } from '@/lib/utils';

const STATUS_VARIANTS = {
  emerald: 'bg-[#ECFDF5] text-[#065F46]',
  blue: 'bg-[#F0F9FF] text-[#075985]',
  sky: 'bg-[#F0F9FF] text-[#075985]',
  amber: 'bg-[#FFFBEB] text-[#92400E]',
  red: 'bg-[#FFF1F2] text-[#9F1239]',
  rose: 'bg-[#FFF1F2] text-[#9F1239]',
  purple: 'bg-[#F5F3FF] text-[#5B21B6]',
  violet: 'bg-[#F5F3FF] text-[#5B21B6]',
  teal: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
  slate: 'bg-[#F1F5F9] text-[#1E293B]',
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
 * Semantic pastel status pill matching the Executive Teal Design System.
 */
export function StatusBadge({ status, label, variant, className }) {
  const normalized = String(status || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const resolvedVariant = variant || STATUS_MAP[normalized] || 'slate';
  const displayLabel = label ?? formatStatusLabel(status);

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        STATUS_VARIANTS[resolvedVariant] || STATUS_VARIANTS.slate,
        className
      )}
    >
      {displayLabel}
    </span>
  );
}

export default StatusBadge;
