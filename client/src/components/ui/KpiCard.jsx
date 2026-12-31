import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: {
    border: 'border-l-[#147A6E]',
    chip: 'bg-[#F0FDFA] text-[#147A6E]',
  },
  emerald: {
    border: 'border-l-[#059669]',
    chip: 'bg-[#ECFDF5] text-[#059669]',
  },
  blue: {
    border: 'border-l-[#0284C7]',
    chip: 'bg-[#F0F9FF] text-[#0284C7]',
  },
  sky: {
    border: 'border-l-[#0284C7]',
    chip: 'bg-[#F0F9FF] text-[#0284C7]',
  },
  indigo: {
    border: 'border-l-[#4F46E5]',
    chip: 'bg-[#EEF2FF] text-[#4F46E5]',
  },
  amber: {
    border: 'border-l-[#D97706]',
    chip: 'bg-[#FFFBEB] text-[#D97706]',
  },
  orange: {
    border: 'border-l-[#EA580C]',
    chip: 'bg-[#FFF7ED] text-[#EA580C]',
  },
  rose: {
    border: 'border-l-[#E11D48]',
    chip: 'bg-[#FFF1F2] text-[#E11D48]',
  },
  red: {
    border: 'border-l-[#E11D48]',
    chip: 'bg-[#FFF1F2] text-[#E11D48]',
  },
  violet: {
    border: 'border-l-[#7C3AED]',
    chip: 'bg-[#F5F3FF] text-[#7C3AED]',
  },
  purple: {
    border: 'border-l-[#7C3AED]',
    chip: 'bg-[#F5F3FF] text-[#7C3AED]',
  },
  cyan: {
    border: 'border-l-[#0284C7]',
    chip: 'bg-[#ECFEFF] text-[#0284C7]',
  },
};

/**
 * Neutral Executive KPI Card with crisp 1px slate border, muted uppercase label,
 * subtle neutral icon chip, tabular-nums hero value, and calm metadata subtext.
 */
export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  className,
  onClick,
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-5 py-4 transition-all',
        onClick && 'cursor-pointer hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 leading-tight pt-0.5">
          {label}
        </span>
        {Icon && (
          <div className="h-8 w-8 rounded-lg bg-slate-50 text-slate-500 border border-slate-200/80 flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4" strokeWidth={2} />
          </div>
        )}
      </div>

      <div className="mt-2 text-[22px] font-bold leading-tight text-[#0F172A] tabular-nums tracking-[-0.015em]">
        {value}
      </div>

      {subtitle && (
        <p className="mt-1 text-[12px] font-medium text-slate-500 leading-snug truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
