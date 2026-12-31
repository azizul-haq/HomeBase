import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: 'bg-[#E4EEEA] text-[#123B36] border-[#A9CDB8]/70',
  emerald: 'bg-[#E4EEEA] text-[#2E7D6D] border-[#A9CDB8]/70',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/70',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/70',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/70',
  red: 'bg-rose-50 text-rose-700 border-rose-200/70',
  purple: 'bg-violet-50 text-violet-700 border-violet-200/70',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/70',
  slate: 'bg-[#F2F7F5] text-[#425B57] border-[#D8E5DF]',
};

/**
 * HomeBase Executive KPI Card:
 * - Default: crisp white card surface with ColorHunt hairline border, layered elevation,
 *   and semantic icon container tint driven by `accent`.
 * - Highlight (`highlight={true}`): deep executive forest (#123B36) card with sage/teal focal badge.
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
        'group relative rounded-2xl px-5 py-4 transition-all duration-200',
        highlight
          ? 'bg-gradient-to-br from-[#123B36] via-[#15453F] to-[#1B554D] border border-[#25635A] text-white shadow-[0_10px_28px_-8px_rgba(18,59,54,0.34)]'
          : 'bg-white border border-[#D8E5DF] text-[#0C2522] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)]',
        onClick &&
          (highlight
            ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-8px_rgba(18,59,54,0.42)]'
            : 'cursor-pointer hover:-translate-y-0.5 hover:border-[#A9CDB8] hover:shadow-[0_8px_20px_-6px_rgba(18,59,54,0.10)]'),
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-[0.07em] leading-tight pt-1',
            highlight ? 'text-[#A9CDB8]' : 'text-[#55706C]'
          )}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]',
              highlight
                ? 'bg-[#3E8E7E]/25 border-[#A9CDB8]/35 text-[#E4EEEA]'
                : accentTone
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
        )}
      </div>

      <div
        className={cn(
          'mt-2.5 text-[24px] font-bold font-display leading-tight tabular-nums tracking-[-0.02em]',
          highlight ? 'text-white' : 'text-[#0C2522]'
        )}
      >
        {value}
      </div>

      {subtitle && (
        <p
          className={cn(
            'mt-1.5 text-[12px] font-medium leading-snug truncate',
            highlight ? 'text-[#C8DFD6]' : 'text-[#55706C]'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
