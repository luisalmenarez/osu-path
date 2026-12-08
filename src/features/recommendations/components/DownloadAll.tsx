'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';

import {
  downloadedSets,
  type FetchedMap,
  fetchOsz,
  fileName,
  markDownloaded,
  pickFolder,
  runQueue,
  saveMode,
  splitBySize,
  writeToFolder,
} from '@/features/recommendations/download';
import { useAbortOnUnmount } from '@/hooks/use-abort-on-unmount';
import { useHydrated } from '@/hooks/use-hydrated';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';

import { DownloadAllResult, type Finished, outline, pill } from './DownloadAllResult';
import { useDownloadedSets } from './DownloadButton';

type Phase =
  { kind: 'idle' } | { kind: 'running'; current: number; total: number; bytes: number } | Finished;

const primary = `${pill} bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_var(--glow-primary)]`;

/**
 * "Descargar todos (N)": the active list's maps not downloaded yet, fetched one after another in
 * the background, with the browser asking only once (osu!path 025): Chromium writes each .osz into
 * a folder picked in the click; the rest save one .zip at the end. Progress on view, a way to stop,
 * and the maps no mirror gave listed with their direct link. Leaving the tab or the page cancels it.
 */
export function DownloadAll({
  maps,
  list,
}: {
  maps: { setId: number; title: string }[];
  list: string;
}) {
  const { t, f } = getDictionary(usePageLocale());
  const downloaded = useDownloadedSets();
  const pending = maps.filter((map) => !downloaded.has(map.setId)).length;
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const run = useAbortOnUnmount();
  // Which way this browser goes, known only once hydrated: the server can't tell.
  const mode = useHydrated() ? saveMode(window) : null;

  async function start() {
    const folder = await pickFolder(window); // first, while the click still counts as a gesture
    if (folder === 'canceled') return;
    const signal = run.start();
    const titles = new Map(maps.map((map) => [map.setId, map.title]));
    const fetched: FetchedMap[] = [];
    let bytes = 0;
    const result = await runQueue(
      maps.map((map) => map.setId),
      {
        skip: downloadedSets(),
        signal,
        onProgress: (current, total) => setPhase({ kind: 'running', current, total, bytes }),
        async download(setId, abort) {
          const blob = await fetchOsz(setId, abort);
          if (!blob) return false;
          const name = fileName(setId, titles.get(setId) ?? '');
          if (folder) {
            await writeToFolder(folder, name, blob);
            markDownloaded(setId);
          } else {
            fetched.push({ setId, name, blob }); // saved as a .zip at the end
          }
          bytes += blob.size;
          return true;
        },
      },
    );
    setPhase({
      kind: 'done',
      saved: result.saved,
      canceled: result.canceled,
      bytes,
      failed: result.failed.map((setId) => ({ setId, title: titles.get(setId) ?? '' })),
      parts: folder ? null : splitBySize(fetched),
    });
  }

  return (
    <div className='flex flex-col gap-2.5'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        {phase.kind === 'running' ? (
          <button type='button' onClick={run.abort} className={outline}>
            {t.download.cancel}
          </button>
        ) : (
          <button
            type='button'
            disabled={pending === 0}
            onClick={() => void start()}
            className={primary}
          >
            <Download aria-hidden className='size-4' />
            {pending === 0 ? t.download.allDone : t.download.all(pending)}
          </button>
        )}
        <p role='status' className='m-0 text-sm font-bold text-muted-foreground'>
          {phase.kind === 'running'
            ? t.download.progress(phase.current, phase.total, f.megabytes(phase.bytes))
            : null}
          {phase.kind === 'done'
            ? phase.parts
              ? t.download.fetched(phase, f.megabytes(phase.bytes))
              : t.download.inFolder(phase)
            : null}
        </p>
      </div>
      {/* On a phone the page says instead that .osz files are imported on a computer. */}
      {mode ? (
        <p className='m-0 text-sm text-muted-foreground max-sm:hidden'>
          {mode === 'folder' ? t.download.hintFolder : t.download.hintZip}
        </p>
      ) : null}
      {phase.kind === 'done' ? <DownloadAllResult result={phase} list={list} /> : null}
    </div>
  );
}
