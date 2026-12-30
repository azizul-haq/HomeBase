import React from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Soft blue informational callout card for modal & page rules.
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
        'rounded-[10px] bg-[#EEF6FF] border border-[#BFDBFE] px-4 py-3 flex items-start gap-3',
        className
      )}
    >
      {Icon && (
        <Icon className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
      )}
      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-[12px] font-semibold text-[#1E40AF] leading-snug">
            {title}
          </p>
        )}
        {description && (
          <p className="text-[11.5px] text-[#1E3A8A] mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
        {children && (
          <div className="text-[11.5px] text-[#1E3A8A] mt-0.5 leading-relaxed">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export default InfoCallout;
