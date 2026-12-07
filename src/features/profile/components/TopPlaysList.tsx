'use client';

import { ChevronDown } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

import { cn } from '@/lib/utils';

/**
 * The top plays' list: every row is already on the page, and only the first `first` show until
 * "Ver más" opens the rest, without asking the server again.
 */
export function TopPlaysList({
  children,
  total,
  first,
  label,
  labels,
}: {
  children: ReactNode;
  total: number;
  first: number;
  label: string;
  labels: { more: string; less: string };
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <ol
        id={id}
        aria-label={label}
        className={cn(
          'm-0 flex list-none flex-col gap-2 p-0',
          // Rows past the first 10 (TOP_PLAYS_FIRST) stay hidden, out of the tab order too, until
          // the list opens. A class can't take the number, so it is written here.
          !open && '[&>li:nth-child(n+11)]:hidden',
        )}
      >
        {children}
      </ol>
      {total > first ? (
        <button
          type='button'
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className='inline-flex min-h-11 cursor-pointer items-center gap-2 self-center rounded-full border border-border bg-muted px-5 text-[15px] font-extrabold text-foreground hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
        >
          {open ? labels.less : labels.more}
          <ChevronDown
            aria-hidden
            className={cn('size-4 motion-safe:transition-transform', open && 'rotate-180')}
          />
        </button>
      ) : null}
    </>
  );
}
