import React from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Calm executive informational callout card for modal & page guidance.
 */
export function InfoCallout({
  title,
  description,
  children,
  icon: Icon = Info,
  className,
}) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-emerald-50/75 border border-emerald-200/80 px-4 py-3.5 flex items-start gap-3',
        className
      )}
    >
      {Icon && (
        <div className="h-7 w-7 rounded-lg bg-[#0B221C] text-[#17CF97] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <Icon className="h-3.5 w-3.5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-[12.5px] font-bold text-slate-900 leading-snug">
            {title}
          </p>
        )}
        {description && (
          <p className="text-[12px] text-slate-700 mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
        {children && (
          <div className="text-[12px] text-slate-700 mt-0.5 leading-relaxed">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export default InfoCallout;
