'use client';

import { ChevronDown, SquareTerminal } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import type { KeyboardEvent } from 'react';

import type { ListName } from '@/features/recommendations/rules';
import { cn } from '@/lib/utils';

import { CopyCommand } from './CopyCommand';
import { DownloadAll } from './DownloadAll';
import { MapCard, type MapCardData } from './MapCard';

export type TabList = {
  name: ListName;
  label: string;
  sentence: string;
  command: string;
  maps: MapCardData[];
};

const isList = (lists: TabList[], value: string | null) =>
  lists.find((list) => list.name === value);

/**
 * "Mapas para ti": the three lists as glass tabs. The chosen one lives in the URL (?lista=pulir),
 * changed in place with history.replaceState, which Next keeps in step with useSearchParams: the
 * server is never asked again. Arrow keys, Home and End move between tabs.
 */
export function MapListsTabs({
  lists,
  labels,
}: {
  lists: TabList[];
  labels: {
    title: string;
    tablist: string;
    empty: string;
    copy: { copy: string; copied: string; failed: string };
    download: { source: string; phone: string; terminal: string; terminalText: string };
  };
}) {
  const params = useSearchParams();
  const current = isList(lists, params.get('lista')) ?? lists[0]!;

  function select(name: ListName, focus = false) {
    window.history.replaceState(null, '', `?lista=${name}${window.location.hash}`);
    if (focus) document.getElementById(`tab-${name}`)?.focus();
  }

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    const index = lists.indexOf(current);
    const next = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1 + lists.length,
      Home: 0,
      End: lists.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(lists[next % lists.length]!.name, true);
  }

  return (
    <section id='mapas' aria-labelledby='mapas-titulo' className='flex scroll-mt-24 flex-col gap-5'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <h2 id='mapas-titulo' className='m-0 text-[30px] font-semibold'>
          {labels.title}
        </h2>
        <div
          role='tablist'
          aria-label={labels.tablist}
          // On a phone the three share the width, the count under the name, so none is cut.
          className='glass grid w-full grid-cols-3 gap-1 rounded-[22px] border border-border p-1 sm:flex sm:w-auto sm:rounded-full'
        >
          {lists.map((list) => {
            const selected = list === current;
            return (
              <button
                key={list.name}
                id={`tab-${list.name}`}
                type='button'
                role='tab'
                aria-selected={selected}
                aria-controls={`panel-${list.name}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(list.name)}
                onKeyDown={move}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[18px] px-1.5 py-1 text-[13px] leading-tight font-bold whitespace-nowrap transition-[background-color,color] duration-200 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:flex-row sm:gap-2 sm:rounded-full sm:px-[18px] sm:py-0 sm:text-[15px]',
                  selected
                    ? 'bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_var(--glow-primary)]'
                    : 'text-muted-foreground',
                )}
              >
                {list.label}
                <span className='rounded-full bg-count px-2 text-[11px] font-extrabold sm:py-0.5 sm:text-xs'>
                  {list.maps.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div
        id={`panel-${current.name}`}
        role='tabpanel'
        aria-labelledby={`tab-${current.name}`}
        tabIndex={0}
        className='flex flex-col gap-5 rounded-tile focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
      >
        <p className='m-0 max-w-[640px] text-base leading-[1.45] text-muted-foreground'>
          {current.sentence}
        </p>
        {current.maps.length > 0 ? (
          <div className='flex flex-col gap-2'>
            {/* A new queue per list: leaving the tab cancels the one running. */}
            <DownloadAll key={current.name} maps={current.maps} list={current.label} />
            <p className='m-0 max-w-[720px] text-sm leading-[1.45] text-muted-foreground'>
              {labels.download.source}
              <span className='sm:hidden'> {labels.download.phone}</span>
            </p>
          </div>
        ) : null}
        {current.maps.length === 0 ? (
          <p className='tile m-0 px-6 py-10 text-center text-muted-foreground'>{labels.empty}</p>
        ) : (
          <ul
            aria-label={current.label}
            className='m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5 p-0'
          >
            {current.maps.map((map, index) => (
              <li
                key={map.key}
                className='flex animate-rise flex-col [&>div]:flex-1'
                style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
              >
                <MapCard map={map} index={index} />
              </li>
            ))}
          </ul>
        )}
        <details className='group'>
          <summary className='inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full text-[15px] font-bold text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
            <SquareTerminal aria-hidden className='size-4' />
            {labels.download.terminal}
            <ChevronDown
              aria-hidden
              className='size-4 group-open:rotate-180 motion-safe:transition-transform'
            />
          </summary>
          <div className='flex flex-col gap-2.5 pt-2'>
            <p className='m-0 max-w-[640px] text-sm text-muted-foreground'>
              {labels.download.terminalText}
            </p>
            <CopyCommand command={current.command} labels={labels.copy} />
          </div>
        </details>
      </div>
    </section>
  );
}
