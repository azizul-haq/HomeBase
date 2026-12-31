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
        'rounded-2xl bg-[#E4EEEA]/75 border border-[#A9CDB8]/80 px-4 py-3.5 flex items-start gap-3',
        className
      )}
    >
      {Icon && (
        <div className="h-7 w-7 rounded-lg bg-[#123B36] text-[#E4EEEA] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <Icon className="h-3.5 w-3.5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-[12.5px] font-bold text-[#0C2522] leading-snug">
            {title}
          </p>
        )}
        {description && (
          <p className="text-[12px] text-[#2B4642] mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
        {children && (
          <div className="text-[12px] text-[#2B4642] mt-0.5 leading-relaxed">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export default InfoCallout;
