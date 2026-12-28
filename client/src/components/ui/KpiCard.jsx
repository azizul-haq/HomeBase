import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: {
    border: 'border-l-[#0F766E]',
    chip: 'bg-[#F0FDFA] text-[#0F766E]',
  },
  emerald: {
    border: 'border-l-[#059669]',
    chip: 'bg-[#ECFDF5] text-[#059669]',
  },
  blue: {
    border: 'border-l-[#2563EB]',
    chip: 'bg-[#EFF6FF] text-[#2563EB]',
  },
  sky: {
    border: 'border-l-[#4B9CD3]',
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
  red: {
    border: 'border-l-[#D63333]',
    chip: 'bg-[#FEF2F2] text-[#D63333]',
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
        'bg-white rounded-[10px] border border-[#E5EAEB] border-l-4 px-4 py-3.5 transition-shadow',
        palette.border,
        onClick && 'cursor-pointer hover:shadow-sm',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.6px] text-[#64748B] leading-tight pt-0.5">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-7 w-7 rounded-lg flex items-center justify-center shrink-0',
              palette.chip
            )}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
          </div>
        )}
      </div>

      <div className="mt-1.5 text-[22px] font-bold leading-tight text-[#0F172A] tabular-nums tracking-[-0.01em]">
        {value}
      </div>

      {subtitle && (
        <p className="mt-1 text-[11px] text-[#64748B] leading-snug truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
