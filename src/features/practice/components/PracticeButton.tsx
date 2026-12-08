'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useOptimistic, useRef, useState, useTransition } from 'react';

import { addToPractice, removeFromPractice } from '@/features/practice/actions';
import { changeLocal, useLocalPractice } from '@/features/practice/local-practice';
import { practiceKey } from '@/features/practice/rules';
import type { PracticeTarget } from '@/features/practice/schema';
import { useDismiss } from '@/hooks/use-dismiss';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

const form = (fields: Record<string, string | number>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
  return data;
};

/**
 * "Practicar" (docs/decisions.md, osu!path 033): saves the map, with its difficulty and mods, in
 * "mi perfil"'s practice list, or takes it out. `saved` comes from the database; null means
 * there is none and the list lives in this browser. Without "mi perfil" it says to mark one
 * first: `claim` is the page's "Este soy yo", or else a link to the search.
 */
export function PracticeButton({
  target,
  meId,
  saved,
  claim,
  large = false,
  className,
}: {
  target: PracticeTarget;
  meId: number | null;
  saved: boolean | null;
  claim?: ReactNode;
  /** The size of a page's main buttons (a map's page), not a card's. */
  large?: boolean;
  className?: string;
}) {
  const locale = usePageLocale();
  const { t } = getDictionary(locale);
  const key = practiceKey(target);
  // Also the browser's list: a write the database refused falls back to it.
  const local = useLocalPractice(meId).some((map) => practiceKey(map) === key);
  const [isSaved, setSaved] = useOptimistic(Boolean(saved) || local);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useId();
  useDismiss({ open, area, trigger, onClose: () => setOpen(false) });

  function keepLocally(userId: number, add: boolean) {
    changeLocal(
      userId,
      add ? { kind: 'add', map: { ...target, status: null } } : { kind: 'remove', key: target },
    );
  }

  function toggle() {
    if (meId === null) return setOpen(!open);
    const add = !isSaved;
    if (saved === null) return keepLocally(meId, add);
    startTransition(async () => {
      setSaved(add);
      const result = await (add ? addToPractice(form(target)) : removeFromPractice(form(target)));
      if (!result.ok && result.reason === 'local') keepLocally(meId, add);
    });
  }

  return (
    <div ref={area} className={cn('relative', className)}>
      <button
        ref={trigger}
        type='button'
        onClick={toggle}
        aria-pressed={meId === null ? undefined : isSaved}
        aria-expanded={meId === null ? open : undefined}
        aria-controls={meId === null && open ? panel : undefined}
        disabled={pending}
        className={cn(
          'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-extrabold transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:cursor-progress',
          isSaved
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-scrim-line bg-scrim text-art-ink hover:border-primary',
          large && 'min-h-12 px-5 text-[15px]',
        )}
      >
        {isSaved ? (
          <BookmarkCheck aria-hidden className='size-4' />
        ) : (
          <Bookmark aria-hidden className='size-4' />
        )}
        {isSaved ? t.practice.saved : t.practice.add}
        <span className='sr-only'>{t.practice.map(target.title, target.version)}</span>
      </button>
      {meId === null && open ? (
        <div
          id={panel}
          role='status'
          className='absolute top-full left-0 z-20 mt-2 flex w-[min(18rem,calc(100vw-2rem))] flex-col gap-3 rounded-[18px] border border-border bg-popover p-4 text-left text-sm text-popover-foreground shadow-[var(--tile-shadow)]'
        >
          <p className='m-0'>{t.practice.needMe}</p>
          {claim ?? (
            <Link
              href={localePath(locale, '/')}
              className='font-extrabold text-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
            >
              {t.practice.findMe}
            </Link>
          )}
        </div>
      ) : null}
    </div>
  );
}
