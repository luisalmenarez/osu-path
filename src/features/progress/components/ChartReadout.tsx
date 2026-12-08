'use client';

import { type KeyboardEvent, type PointerEvent, useState } from 'react';

import { cn } from '@/lib/utils';

export type ReadoutPoint = { key: string; x: number; y: number; day: string; value: string };

/**
 * The hover layer of a progress chart: a hairline that snaps to the nearest day and a readout of
 * its value. A slider for the keyboard (arrows, Home, End) with the same readout; the table under
 * the chart has every value without it.
 */
export function ChartReadout({
  points,
  label,
  tone,
}: {
  points: ReadoutPoint[];
  label: string;
  tone: 'primary' | 'highlight';
}) {
  const [active, setActive] = useState<number | null>(null);
  const point = active === null ? null : points[active];
  const last = points.length - 1;

  function nearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    let best = 0;
    points.forEach((p, index) => {
      if (Math.abs(p.x - x) < Math.abs(points[best]!.x - x)) best = index;
    });
    setActive(best);
  }

  function step(event: KeyboardEvent<HTMLDivElement>) {
    const at = active ?? last;
    const next = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, next)));
  }

  return (
    <div
      role='slider'
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={active ?? last}
      aria-valuetext={`${(point ?? points[last])!.day}: ${(point ?? points[last])!.value}`}
      onPointerMove={nearest}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(last)}
      onBlur={() => setActive(null)}
      onKeyDown={step}
      className='absolute inset-0 cursor-crosshair touch-pan-y rounded-lg focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      {point ? (
        <>
          <span
            aria-hidden
            className='pointer-events-none absolute inset-y-0 w-px bg-foreground/30'
            style={{ left: `${point.x}%` }}
          />
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-card',
              tone === 'primary' ? 'bg-primary' : 'bg-highlight',
            )}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
          />
          {/* Shifted by its own width as far as the point is across, so it never leaves the plot. */}
          <span
            aria-hidden
            className='pointer-events-none absolute -top-2 flex flex-col rounded-xl border border-border bg-popover px-3 py-1.5 whitespace-nowrap shadow-lg'
            style={{ left: `${point.x}%`, transform: `translate(-${point.x}%, -100%)` }}
          >
            <span className='font-heading text-base font-bold text-foreground'>{point.value}</span>
            <span className='text-xs font-bold text-muted-foreground'>{point.day}</span>
          </span>
        </>
      ) : null}
    </div>
  );
}
