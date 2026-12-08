'use client';

import { X } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';

import { CoverArt } from '@/components/shared/CoverArt';
import { NewTabLink } from '@/components/shared/NewTabLink';
import { removeFromPractice, setPracticeStatus } from '@/features/practice/actions';
import { changeLocal } from '@/features/practice/local-practice';
import {
  applyChange,
  type PracticeChange,
  practiceKey,
  type PracticePlay,
  practiceStatus,
  withStatuses,
} from '@/features/practice/rules';
import {
  PRACTICE_STATUSES,
  type PracticeMap,
  type PracticeStatus,
} from '@/features/practice/schema';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

const STATUS_LOOK: Record<PracticeStatus, string> = {
  TO_PLAY: 'border-border bg-muted text-muted-foreground',
  PLAYING: 'border-highlight text-highlight',
  MASTERED: 'border-primary bg-primary text-primary-foreground',
};
const focus = 'focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';

/**
 * A player's practice list (docs/decisions.md, osu!path 033): each map with its status, worked
 * out from `plays` (their top and recent plays) unless set by hand. Its owner changes a status or
 * takes a map out: in the database (`mode` "db") or in this browser ("local").
 */
export function PracticeList({
  label,
  maps,
  plays,
  topAccuracy,
  editable,
  ownerId,
  mode,
}: {
  label: string;
  maps: readonly PracticeMap[];
  plays: readonly PracticePlay[];
  topAccuracy: number;
  editable: boolean;
  ownerId: number;
  mode: 'db' | 'local';
}) {
  const { t } = getDictionary(usePageLocale());
  const [shown, change] = useOptimistic(maps, (list, next: PracticeChange) =>
    applyChange(list, next),
  );
  const [, startTransition] = useTransition();
  const rows = withStatuses(shown, plays, topAccuracy);

  function apply(next: PracticeChange, fields: Record<string, string | number>) {
    if (mode === 'local') return changeLocal(ownerId, next);
    startTransition(async () => {
      change(next);
      const data = new FormData();
      for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
      const run = next.kind === 'remove' ? removeFromPractice : setPracticeStatus;
      const result = await run(data);
      if (!result.ok && result.reason === 'local') changeLocal(ownerId, next);
    });
  }

  return (
    <div className='flex flex-col gap-4'>
      <p className='m-0 flex flex-wrap gap-2'>
        {PRACTICE_STATUSES.map((status) => (
          <span
            key={status}
            className={cn(
              'rounded-full border px-3 py-1 text-[13px] font-extrabold',
              STATUS_LOOK[status],
            )}
          >
            {t.practice.count(
              rows.filter((row) => row.current === status).length,
              t.practice.statuses[status],
            )}
          </span>
        ))}
      </p>
      <ul aria-label={label} className='m-0 flex list-none flex-col gap-2 p-0'>
        {rows.map((map, index) => {
          const name = t.practice.map(map.title, map.version);
          const key = { beatmapId: map.beatmapId, mods: map.mods };
          const auto = practiceStatus({ ...map, status: null }, plays, topAccuracy);
          return (
            <li
              key={practiceKey(map)}
              // Phone: the title and the remove button, then the status. From sm, one row with the cover.
              className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-stat border border-border bg-card px-3 py-2.5 shadow-[var(--tile-shadow)] [grid-template-areas:"title_remove"_"status_status"] sm:grid-cols-[7.5rem_minmax(0,1fr)_auto_auto] sm:px-4 sm:[grid-template-areas:"thumb_title_status_remove"]'
            >
              <span
                aria-hidden
                className='relative hidden h-14 overflow-hidden rounded-[12px] bg-art [mask-image:linear-gradient(to_right,black_55%,transparent)] [grid-area:thumb] sm:block'
              >
                <CoverArt setId={map.setId} index={index} />
              </span>
              <NewTabLink
                href={`https://osu.ppy.sh/beatmapsets/${map.setId}#osu/${map.beatmapId}`}
                newTab={t.site.newTab}
                className={cn(
                  'flex min-w-0 flex-col text-foreground no-underline [grid-area:title]',
                  focus,
                )}
              >
                <span className='truncate text-[15px]'>
                  <span className='font-extrabold'>{map.title}</span>{' '}
                  <span className='text-muted-foreground'>{t.player.by(map.artist)}</span>
                </span>
                <span className='truncate text-[13px] text-muted-foreground'>
                  {map.version} ·{' '}
                  <span className='font-extrabold text-highlight'>{map.mods || 'NM'}</span>
                </span>
              </NewTabLink>
              {editable ? (
                <select
                  aria-label={t.practice.status(name)}
                  value={map.status ?? 'AUTO'}
                  onChange={(event) => {
                    const value = event.target.value as PracticeStatus | 'AUTO';
                    const status = value === 'AUTO' ? null : value;
                    apply({ kind: 'status', key, status }, { ...key, status: value });
                  }}
                  className={cn(
                    'min-h-11 cursor-pointer justify-self-start rounded-full border bg-card px-3 text-[13px] font-extrabold [grid-area:status]',
                    STATUS_LOOK[map.current],
                    map.current === 'MASTERED' ? 'bg-primary' : 'bg-card',
                    focus,
                  )}
                >
                  <option value='AUTO'>{t.practice.auto(t.practice.statuses[auto])}</option>
                  {PRACTICE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t.practice.statuses[status]}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  className={cn(
                    'justify-self-start rounded-full border px-3 py-1 text-[13px] font-extrabold [grid-area:status]',
                    STATUS_LOOK[map.current],
                  )}
                >
                  {t.practice.statuses[map.current]}
                </span>
              )}
              {editable ? (
                <button
                  type='button'
                  onClick={() => apply({ kind: 'remove', key }, key)}
                  aria-label={t.practice.remove(name)}
                  className={cn(
                    'grid size-11 cursor-pointer place-items-center rounded-full border border-border text-muted-foreground [grid-area:remove] hover:border-primary hover:text-foreground',
                    focus,
                  )}
                >
                  <X aria-hidden className='size-4' />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
