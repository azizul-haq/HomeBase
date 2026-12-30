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
 * Executive Teal KPI Card with left semantic border, uppercase label,
 * pastel icon chip, tabular-nums hero value, and muted subtitle.
 */
export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  accent = 'teal',
  className,
  onClick,
}) {
  const palette = ACCENT_STYLES[accent] || ACCENT_STYLES.teal;

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white rounded-2xl border border-[#EEF2F6] border-l-4 shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] px-5 py-4 transition-shadow',
        palette.border,
        onClick && 'cursor-pointer hover:shadow-[0_10px_28px_-6px_rgba(18,45,45,0.12)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#334155] leading-tight pt-0.5">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-9 w-9 rounded-xl flex items-center justify-center shrink-0',
              palette.chip
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={2.2} />
          </div>
        )}
      </div>

      <div className="mt-2 text-[23px] font-bold leading-tight text-[#0F172A] tabular-nums tracking-[-0.015em]">
        {value}
      </div>

      {subtitle && (
        <p className="mt-1 text-[12px] font-medium text-[#475569] leading-snug truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
