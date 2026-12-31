import React, { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Icons8 Fluency icon wrapper with automatic Lucide fallback so icons
 * always render cleanly even in offline/restricted environments.
 *
 * Usage:
 *   <Icons8Icon name="apartment" fallback={Building2} size={32} />
 */
export function Icons8Icon({
  name,
  style = 'fluency',
  size = 32,
  alt = '',
  fallback: FallbackIcon = null,
  className = '',
  fallbackClassName = 'h-5 w-5 text-[#123B36]',
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !name) {
    if (FallbackIcon) {
      return <FallbackIcon className={cn(fallbackClassName, className)} aria-hidden="true" />;
    }
    return null;
  }

  const pixelReq = size <= 48 ? 96 : 144;
  const src = `https://img.icons8.com/${style}/${pixelReq}/${name}.png`;

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('object-contain select-none shrink-0', className)}
      style={{ width: size, height: size }}
    />
  );
}

export default Icons8Icon;
