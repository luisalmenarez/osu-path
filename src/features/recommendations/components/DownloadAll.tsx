'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';

import {
  downloadedSets,
  downloadSet,
  type QueueResult,
  runQueue,
} from '@/features/recommendations/download';
import { useAbortOnUnmount } from '@/hooks/use-abort-on-unmount';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';

import { useDownloadedSets } from './DownloadButton';

type Phase =
  | { kind: 'idle' }
  | { kind: 'confirm' }
  | { kind: 'running'; current: number; total: number }
  | ({ kind: 'done' } & QueueResult);

const pill =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-[18px] text-[15px] font-extrabold focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:cursor-default disabled:opacity-60';
const primary = `${pill} bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_var(--glow-primary)]`;
const outline = `${pill} border border-border text-foreground hover:border-primary`;

/**
 * "Descargar todos (N)": the active list's maps not downloaded yet, one after another, with the
 * progress on view and a way to stop. It warns first that the browser may ask to allow several
 * files. Leaving the tab or the page cancels it.
 */
export function DownloadAll({ maps }: { maps: { setId: number; title: string }[] }) {
  const { t } = getDictionary(usePageLocale());
  const downloaded = useDownloadedSets();
  const pending = maps.filter((map) => !downloaded.has(map.setId)).length;
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const run = useAbortOnUnmount();

  async function start() {
    const signal = run.start();
    const titles = new Map(maps.map((map) => [map.setId, map.title]));
    const result = await runQueue(
      maps.map((map) => map.setId),
      {
        skip: downloadedSets(),
        signal,
        onProgress: (current, total) => setPhase({ kind: 'running', current, total }),
        download: (setId, abort) => downloadSet({ setId, title: titles.get(setId) ?? '' }, abort),
      },
    );
    setPhase({ kind: 'done', ...result });
  }

  return (
    <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
      {phase.kind === 'confirm' ? (
        <div className='flex flex-wrap items-center gap-2.5'>
          <p className='m-0 max-w-[420px] text-sm font-bold text-foreground'>
            {t.download.warning}
          </p>
          {/* The button that opened this step is gone: the focus moves to the next decision. */}
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type='button' autoFocus onClick={() => void start()} className={primary}>
            {t.download.start}
          </button>
          <button type='button' onClick={() => setPhase({ kind: 'idle' })} className={outline}>
            {t.download.notNow}
          </button>
        </div>
      ) : phase.kind === 'running' ? (
        <button type='button' onClick={run.abort} className={outline}>
          {t.download.cancel}
        </button>
      ) : (
        <button
          type='button'
          disabled={pending === 0}
          onClick={() => setPhase({ kind: 'confirm' })}
          className={primary}
        >
          <Download aria-hidden className='size-4' />
          {pending === 0 ? t.download.allDone : t.download.all(pending)}
        </button>
      )}
      <p role='status' className='m-0 text-sm font-bold text-muted-foreground'>
        {phase.kind === 'running' ? t.download.progress(phase.current, phase.total) : null}
        {phase.kind === 'done' ? t.download.finished(phase) : null}
      </p>
    </div>
  );
}
