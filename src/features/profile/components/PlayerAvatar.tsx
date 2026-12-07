'use client';

import Image from 'next/image';
import { useState } from 'react';

/**
 * The osu! avatar inside the gradient ring, straight from a.ppy.sh (no image optimizer: the CSP
 * allows it); the initial when it doesn't load.
 */
export function PlayerAvatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className='size-24 shrink-0 rounded-full bg-brand p-[3px] shadow-[0_0_32px_var(--glow-primary)]'>
      <div className='grid size-full place-items-center overflow-hidden rounded-full bg-muted'>
        {failed ? (
          <span className='text-gradient font-heading text-[42px] font-bold'>
            {name.charAt(0).toUpperCase()}
          </span>
        ) : (
          <Image
            src={src}
            alt=''
            width={90}
            height={90}
            unoptimized
            onError={() => setFailed(true)}
            className='size-full object-cover'
          />
        )}
      </div>
    </div>
  );
}
