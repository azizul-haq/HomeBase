import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1] group-hover:bg-[#0F766E] group-hover:text-white group-hover:border-[#0F766E]',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/60 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/60 group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/60 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80 group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-500',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/60 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600',
  red: 'bg-rose-50 text-rose-700 border-rose-200/60 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600',
  purple: 'bg-violet-50 text-violet-700 border-violet-200/60 group-hover:bg-violet-600 group-hover:text-white group-hover:border-violet-600',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/60 group-hover:bg-violet-600 group-hover:text-white group-hover:border-violet-600',
  slate: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] group-hover:bg-[#0F172A] group-hover:text-white group-hover:border-[#0F172A]',
};

/**
 * HomeBase KPI Card:
 * - Default: flat white surface with crisp neutral slate border and tabular metrics.
 * - Hover: smooth icon badge fill micro-interaction across all pages.
 */
export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  accent = 'teal',
  highlight = false,
  className,
  onClick,
}) {
  const accentTone = ACCENT_STYLES[accent] || ACCENT_STYLES.teal;

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative rounded-xl px-4 py-3.5 transition-all duration-150',
        highlight
          ? 'bg-white border border-[#CBD5E1] text-[#0F172A] shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:border-[#94A3B8] hover:shadow-sm'
          : 'bg-white border border-[#E2E8F0] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#CBD5E1] hover:shadow-sm',
        onClick && 'cursor-pointer hover:border-[#94A3B8]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <span className="text-[12.5px] font-medium text-[#64748B] leading-tight pt-1">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-150',
              highlight
                ? 'bg-[#F0FDFA] border-[#CCFBF1] text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white group-hover:border-[#0F766E]'
                : accentTone
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.9} />
          </div>
        )}
      </div>

      <div className="mt-2 text-[22px] sm:text-[24px] font-bold font-display text-[#0F172A] leading-tight tabular-nums tracking-[-0.02em]">
        {value}
      </div>

      {subtitle && (
        <p className="mt-1 text-[12px] text-[#64748B] leading-snug truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
