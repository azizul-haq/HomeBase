import React from 'react';
import { cn } from '@/lib/utils';

const ACCENT_STYLES = {
  teal: 'bg-teal-50 text-[#0F766E] border-teal-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  blue: 'bg-blue-50 text-blue-700 border-blue-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100',
  red: 'bg-rose-50 text-rose-700 border-rose-100',
  purple: 'bg-violet-50 text-violet-700 border-violet-100',
  violet: 'bg-violet-50 text-violet-700 border-violet-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200/80',
};

/**
 * HomeBase Executive KPI Card:
 * - Default: crisp white card surface with hairline border, layered elevation,
 *   and semantic icon container tint driven by `accent`.
 * - Highlight (`highlight={true}`): deep executive forest card with emerald focal badge.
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
          ? 'bg-gradient-to-br from-[#0B221C] via-[#0F2C24] to-[#13382E] border border-[#1E4A3E] text-white shadow-[0_8px_24px_-6px_rgba(11,34,28,0.28)]'
          : 'bg-white border border-slate-200/80 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_2px_8px_-2px_rgba(15,23,42,0.03)]',
        onClick &&
          (highlight
            ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-6px_rgba(11,34,28,0.36)]'
            : 'cursor-pointer hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-[0_8px_20px_-6px_rgba(15,23,42,0.08)]'),
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-[0.07em] leading-tight pt-1',
            highlight ? 'text-[#9EC4B8]' : 'text-slate-500'
          )}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]',
              highlight
                ? 'bg-[#17CF97]/15 border-[#17CF97]/30 text-[#17CF97]'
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
          highlight ? 'text-white' : 'text-slate-900'
        )}
      >
        {value}
      </div>

      {subtitle && (
        <p
          className={cn(
            'mt-1.5 text-[12px] font-medium leading-snug truncate',
            highlight ? 'text-[#C6DDD6]' : 'text-slate-500'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
