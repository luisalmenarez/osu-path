'use client';

import Image from 'next/image';
import { useState } from 'react';

import { cn } from '@/lib/utils';

/**
 * The osu! avatar inside the gradient ring, straight from a.ppy.sh (no image optimizer: the CSP
 * allows it). The initial sits under the image: it shows while the image loads, and stays if the
 * image fails, even before hydration, when onError can't fire yet (a broken image with an empty
 * alt draws nothing over it).
 */
export function PlayerAvatar({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  /** Another size or glow (the comparison's smaller cards). */
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        'size-24 shrink-0 rounded-full bg-brand p-[3px] shadow-[0_0_32px_var(--glow-primary)]',
        className,
      )}
    >
      <div className='relative grid size-full place-items-center overflow-hidden rounded-full bg-muted'>
        <span aria-hidden className='text-gradient font-heading text-[42px] font-bold'>
          {name.charAt(0).toUpperCase()}
        </span>
        {failed ? null : (
          <Image
            src={src}
            alt=''
            width={90}
            height={90}
            unoptimized
            onError={() => setFailed(true)}
            className='absolute inset-0 size-full object-cover'
          />
        )}
      </div>
    </div>
  );
}
