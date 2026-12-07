'use client';

import type { PointerEvent, ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * The player's card with its 3D tilt: rotateX = (0.5 − y) × 10° and rotateY = (x − 0.5) × 12°, and
 * the sheen following the pointer. It writes CSS variables on the element from the pointer events,
 * so there is no state and no effect. Only with a mouse, and never with reduced motion. The sheen
 * moves with a transform, which the GPU applies, instead of a gradient repainted on every move.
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
    // From its resting place at 30 % of the width, on the top edge.
    card.style.setProperty('--sx', `${(x - 0.3) * box.width}px`);
    card.style.setProperty('--sy', `${y * box.height}px`);
  }

  function rest(event: PointerEvent<HTMLElement>) {
    for (const name of ['--rx', '--ry', '--sx', '--sy']) {
      event.currentTarget.style.removeProperty(name);
    }
  }

  return (
    <article
      data-fx='3d'
      onPointerMove={tilt}
      onPointerLeave={rest}
      className={cn(
        'relative transition-transform duration-200 ease-out [transform-style:preserve-3d] [transform:perspective(1000px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]',
        className,
      )}
    >
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 overflow-hidden rounded-[27px]'
      >
        {/* The old 520 px circle faded out at 45 %: a 234 px radius, centered on the pointer. */}
        <div className='absolute -top-[234px] left-[calc(30%-234px)] size-[468px] bg-[radial-gradient(circle_closest-side,var(--sheen),transparent)] will-change-transform [transform:translate(var(--sx,0px),var(--sy,0px))]' />
      </div>
      {children}
    </article>
  );
}
