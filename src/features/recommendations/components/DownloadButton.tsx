'use client';

import { Check, Download, ExternalLink, LoaderCircle } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';

import { NewTabLink } from '@/components/shared/NewTabLink';
import {
  directLink,
  downloadedSets,
  downloadSet,
  noDownloadedSets,
  subscribeDownloaded,
} from '@/features/recommendations/download';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils';

/** The sets downloaded from this browser; empty on the server and while hydrating. */
export const useDownloadedSets = () =>
  useSyncExternalStore(subscribeDownloaded, downloadedSets, noDownloadedSets);

/**
 * A map's .osz, one click away, saved by the browser from a mirror. If no mirror gives it, a
 * direct link to the first one takes its place.
 */
export function DownloadButton({
  setId,
  title,
  className,
}: {
  setId: number;
  title: string;
  className?: string;
}) {
  const { t } = getDictionary(usePageLocale());
  const downloaded = useDownloadedSets().has(setId);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const look = cn(
    'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-scrim-line bg-scrim px-3.5 text-[13px] font-extrabold text-art-ink no-underline transition-colors duration-200 hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none',
    className,
  );
  const map = <span className='sr-only'>{title}</span>;

  async function download() {
    setState('busy');
    try {
      setState((await downloadSet({ setId, title })) ? 'idle' : 'failed');
    } catch {
      setState('failed');
    }
  }

  if (state === 'failed') {
    return (
      <NewTabLink href={directLink(setId)} newTab={t.site.newTab} className={look}>
        <ExternalLink aria-hidden className='size-4' />
        {t.download.direct} {map}
      </NewTabLink>
    );
  }
  return (
    <button
      type='button'
      onClick={() => void download()}
      disabled={state === 'busy'}
      className={cn(look, 'cursor-pointer disabled:cursor-progress')}
    >
      {state === 'busy' ? (
        <LoaderCircle aria-hidden className='size-4 motion-safe:animate-spin' />
      ) : downloaded ? (
        <Check aria-hidden className='size-4' />
      ) : (
        <Download aria-hidden className='size-4' />
      )}
      {state === 'busy' ? t.download.busy : downloaded ? t.download.done : t.download.one} {map}
    </button>
  );
}
