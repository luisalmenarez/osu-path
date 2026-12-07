'use client';

import type { PointerEvent, ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * The player's card with its 3D tilt: rotateX = (0.5 − y) × 10° and rotateY = (x − 0.5) × 12°, and
 * the sheen following the pointer. It writes CSS variables on the element from the pointer events,
 * so there is no state and no effect. Only with a mouse, and never with reduced motion.
 */
export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  function tilt(event: PointerEvent<HTMLElement>) {
    const card = event.currentTarget;
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
    card.style.setProperty('--ry', `${(x - 0.5) * 12}deg`);
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
  }

  function rest(event: PointerEvent<HTMLElement>) {
    for (const name of ['--rx', '--ry', '--mx', '--my']) {
      event.currentTarget.style.removeProperty(name);
    }
  }

  return (
    <article
      onPointerMove={tilt}
      onPointerLeave={rest}
      className={cn(
        'relative transition-transform duration-200 ease-out [transform-style:preserve-3d] [transform:perspective(1000px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]',
        className,
      )}
    >
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 overflow-hidden rounded-[27px] bg-[radial-gradient(520px_circle_at_var(--mx,30%)_var(--my,0%),var(--sheen),transparent_45%)]'
      />
      {children}
    </article>
  );
}
