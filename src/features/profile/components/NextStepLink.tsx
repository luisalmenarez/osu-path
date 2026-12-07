'use client';

import { ArrowRight } from 'lucide-react';
import type { MouseEvent } from 'react';

/**
 * "Ver mapas para pulir": down to the lists with that tab open. The URL changes in place
 * (?lista=pulir), which the tabs read, so nothing is asked of the server; without JavaScript it is
 * a plain link to the same place.
 */
export function NextStepLink({ label }: { label: string }) {
  function open(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    window.history.replaceState(null, '', '?lista=pulir#mapas');
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('mapas')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }

  return (
    <a
      href='?lista=pulir#mapas'
      onClick={open}
      className='mt-1 inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-highlight px-[18px] text-[15px] font-extrabold text-highlight no-underline focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      {label}
      <ArrowRight aria-hidden className='size-4' />
    </a>
  );
}
