import React from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Clean informational callout card for modal and page guidance.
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
        'rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3.5 flex items-start gap-3',
        className
      )}
    >
      {Icon && (
        <div className="h-7 w-7 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="h-3.5 w-3.5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-[12.5px] font-bold text-[#0F172A] leading-snug">
            {title}
          </p>
        )}
        {description && (
          <p className="text-[12px] text-[#475569] mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
        {children && (
          <div className="text-[12px] text-[#475569] mt-0.5 leading-relaxed">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export default InfoCallout;
