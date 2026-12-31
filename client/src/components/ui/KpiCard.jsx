import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Wise x Figma PropTech KPI Card:
 * - Default: crisp white card (#FFFFFF), subtle #E5E7EB border, #0F172A tabular figure.
 * - Highlight (`highlight={true}`): borderless editorial lime (#E4FA94) with #0B0F19 ink
 *   and #0E2620 / #D9F99D focal icon badge.
 */
export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  highlight = false,
  className,
  onClick,
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl px-5 py-4 transition-all shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        highlight
          ? 'bg-[#E4FA94] border-0'
          : 'bg-white border border-[#E5E7EB]',
        onClick &&
          (highlight
            ? 'cursor-pointer hover:brightness-[0.98] hover:shadow-[0_4px_12px_rgba(14,38,32,0.08)]'
            : 'cursor-pointer hover:border-[#0F766E]/50 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]'),
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-wider leading-tight pt-0.5',
            highlight ? 'text-[#1F2937]' : 'text-[#6B7280]'
          )}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
              highlight
                ? 'bg-[#0E2620] text-[#D9F99D]'
                : 'bg-[#F3F4F6] text-[#0F172A]'
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={2} />
          </div>
        )}
      </div>

      <div
        className={cn(
          'mt-2 text-[22px] font-bold leading-tight tabular-nums tracking-[-0.015em]',
          highlight ? 'text-[#0B0F19]' : 'text-[#0F172A]'
        )}
      >
        {value}
      </div>

      {subtitle && (
        <p
          className={cn(
            'mt-1 text-[12px] font-medium leading-snug truncate',
            highlight ? 'text-[#1F2937]' : 'text-[#6B7280]'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default KpiCard;
