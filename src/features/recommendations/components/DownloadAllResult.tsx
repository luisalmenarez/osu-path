'use client';

import { Check, ExternalLink, FileArchive, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

import { NewTabLink } from '@/components/shared/NewTabLink';
import {
  buildZip,
  directLink,
  type FetchedMap,
  markDownloaded,
  save,
} from '@/features/recommendations/download';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';

/** How "Download all" ended. `parts` are the .zip files to save; null when they went to a folder. */
export type Finished = {
  kind: 'done';
  saved: number;
  canceled: boolean;
  bytes: number;
  failed: { setId: number; title: string }[];
  parts: FetchedMap[][] | null;
};

export const pill =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-[18px] text-[15px] font-extrabold focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:cursor-default disabled:opacity-60';
export const outline = `${pill} border border-border text-foreground hover:border-primary`;

/**
 * After "Download all": the .zip to save in one click (in parts past 500 MB, each its own click
 * and its own dialog), and the maps no mirror gave, each with its direct link.
 */
export function DownloadAllResult({ result, list }: { result: Finished; list: string }) {
  const { t, f } = getDictionary(usePageLocale());
  const [saving, setSaving] = useState<number | null>(null);
  const [savedParts, setSavedParts] = useState<ReadonlySet<number>>(new Set());
  const parts = result.parts ?? [];

  async function savePart(index: number) {
    const part = parts[index];
    if (!part) return;
    setSaving(index);
    try {
      save(await buildZip(part), t.download.zipName(list, index + 1, parts.length));
      for (const map of part) markDownloaded(map.setId);
      setSavedParts((before) => new Set(before).add(index));
    } finally {
      setSaving(null);
    }
  }

  return (
    <>
      {parts.length > 1 ? (
        <p className='m-0 max-w-[640px] text-sm font-bold text-foreground'>
          {t.download.tooBig(f.megabytes(result.bytes), parts.length)}
        </p>
      ) : null}
      {parts.length > 0 ? (
        <div className='flex flex-wrap gap-2.5'>
          {parts.map((part, index) => (
            <button
              key={part[0]?.setId}
              type='button'
              disabled={saving !== null}
              onClick={() => void savePart(index)}
              className={`${outline} border-primary`}
            >
              {saving === index ? (
                <LoaderCircle aria-hidden className='size-4 motion-safe:animate-spin' />
              ) : savedParts.has(index) ? (
                <Check aria-hidden className='size-4' />
              ) : (
                <FileArchive aria-hidden className='size-4' />
              )}
              {parts.length === 1
                ? t.download.saveZip(part.length)
                : t.download.saveZipPart(index + 1, parts.length, part.length)}
              {savedParts.has(index) ? ` · ${t.download.zipSaved}` : null}
            </button>
          ))}
        </div>
      ) : null}
      {result.failed.length > 0 ? (
        <div className='flex flex-col gap-1.5'>
          <p className='m-0 text-sm font-bold text-foreground'>
            {t.download.failed(result.failed.length)}
          </p>
          <ul aria-label={t.download.failedList} className='m-0 flex list-none flex-col gap-1 p-0'>
            {result.failed.map((map) => (
              <li key={map.setId} className='flex flex-wrap items-center gap-x-2 text-sm'>
                <span className='text-muted-foreground'>{map.title}</span>
                <NewTabLink
                  href={directLink(map.setId)}
                  newTab={t.site.newTab}
                  className='inline-flex min-h-6 items-center gap-1 font-bold text-highlight focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
                >
                  <ExternalLink aria-hidden className='size-3.5' />
                  {t.download.direct} <span className='sr-only'>{map.title}</span>
                </NewTabLink>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
