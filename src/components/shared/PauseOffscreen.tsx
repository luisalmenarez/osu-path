'use client';

import type { ReactNode } from 'react';

import { usePauseOffscreen } from '@/hooks/use-pause-offscreen';

/** A box whose endless animations pause while it is off screen (osu!path 027). */
export function PauseOffscreen({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
