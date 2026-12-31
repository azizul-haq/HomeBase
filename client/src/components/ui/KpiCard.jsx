import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]/60',
  emerald: 'bg-[#E4EEEA] text-[#2E7D6D] border-[#A9CDB8]/60',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/60',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/60',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/60',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/60',
  red: 'bg-rose-50 text-rose-700 border-rose-200/60',
  purple: 'bg-violet-50 text-violet-700 border-violet-200/60',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/60',
  slate: 'bg-[#F2F7F5] text-[#425B57] border-[#DCE5E1]',
};

/**
 * HomeBase KPI Card:
 * - Default: flat white surface with hairline border and crisp tabular metrics.
 * - Highlight (`highlight={true}`): subtle forest-mist surface emphasis (#F2F7F5 / #A9CDB8).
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
        'group relative rounded-xl px-4 py-3.5 transition-colors duration-150',
        highlight
          ? 'bg-[#F2F7F5] border border-[#A9CDB8] text-[#0C2522] shadow-[0_1px_2px_rgba(18,59,54,0.04)]'
          : 'bg-white border border-[#DCE5E1] text-[#0C2522] shadow-[0_1px_2px_rgba(18,59,54,0.03)]',
        onClick &&
          (highlight
            ? 'cursor-pointer hover:bg-[#E4EEEA]/70 hover:border-[#3E8E7E]/60'
            : 'cursor-pointer hover:border-[#A9CDB8] hover:bg-[#F7FAF8]'),
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <span className="text-[12px] font-medium text-[#55706C] leading-tight pt-1">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-8 w-8 rounded-lg border flex items-center justify-center shrink-0',
              highlight
                ? 'bg-[#E4EEEA] border-[#A9CDB8]/60 text-[#123B36]'
                : accentTone
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.9} />
          </div>
        )}
      </div>

      <div className="mt-2 text-[22px] sm:text-[24px] font-bold font-display text-[#0C2522] leading-tight tabular-nums tracking-[-0.02em]">
        {value}
      </div>

      {subtitle && (
        <p className="mt-1 text-[12px] text-[#55706C] leading-snug truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
