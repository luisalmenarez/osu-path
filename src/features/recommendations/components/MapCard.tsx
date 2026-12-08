'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { CoverArt } from '@/components/shared/CoverArt';

import { DownloadButton } from './DownloadButton';

/** What a card shows of a map: a recommended one, or one of the catalog. */
export type MapCardData = {
  key: string;
  setId: number;
  /** The map's page on osu!path (/mapas/123?b=…), in the page's language. */
  href: string;
  title: string;
  version: string;
  mods: string[];
  /** Stars with mods, written in the page's language: "4,78★ con mods". */
  stars: string;
  /** Reference pp, written: "131 pp"; empty when no top has it yet. */
  pp: string;
  /** A second chip, by list: the skill it asks ("Speed 41 %") or how many tops have it. */
  chip?: string;
  /** The page's control for this map, on the cover: "Practicar" (osu!path 033). */
  practice?: ReactNode;
};

const chipClass =
  'absolute top-3 rounded-full border border-scrim-line bg-scrim px-[11px] py-[5px] text-[13px] font-extrabold text-art-ink';

/**
 * A recommended map (docs/design/mockups/jugador.html), with the set's real cover straight from
 * assets.ppy.sh and a gradient over it so the chips read; the generated art if it doesn't load.
 * The card opens the map's page on osu!path, which links to osu! (docs/decisions.md, osu!path 024);
 * the download button sits on the cover, beside the link and not inside it (a button can't live
 * in a link).
 */
export function MapCard({
  map,
  index,
  downloadable = true,
}: {
  map: MapCardData;
  index: number;
  /** False in the home page's preview, an illustration. */
  downloadable?: boolean;
}) {
  return (
    <div className='group tile relative flex flex-col transition-transform duration-250 ease-(--ease-out-soft) after:pointer-events-none after:absolute after:-inset-px after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_var(--primary),0_24px_60px_-24px_var(--glow-primary)] after:transition-opacity after:duration-250 hover:-translate-y-1.5 hover:after:opacity-100 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/60'>
      <Link
        href={map.href}
        prefetch={false}
        className='flex flex-1 flex-col text-foreground no-underline focus-visible:outline-none'
      >
        <div className='relative h-[150px] overflow-hidden rounded-t-[23px] bg-art'>
          <div className='absolute inset-0 transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.07]'>
            <CoverArt setId={map.setId} index={index} />
            <div className='absolute inset-0 bg-[linear-gradient(180deg,var(--scrim),transparent_55%)]' />
          </div>
          {map.chip ? <span className={`${chipClass} left-3`}>{map.chip}</span> : null}
          <span className={`${chipClass} right-3`}>{map.mods.join(' ') || 'NM'}</span>
        </div>
        <div className='flex flex-col gap-1 px-[18px] pt-4 pb-[18px]'>
          <div className='truncate text-[17px] font-extrabold'>{map.title}</div>
          <div className='truncate text-sm text-muted-foreground'>{map.version}</div>
          <div className='mt-2.5 flex items-center justify-between'>
            <span className='text-sm font-extrabold text-highlight'>{map.stars}</span>
            {map.pp ? (
              <span className='font-heading text-2xl font-bold text-primary'>{map.pp}</span>
            ) : null}
          </div>
        </div>
      </Link>
      {map.practice ? <div className='absolute top-[94px] left-3'>{map.practice}</div> : null}
      {downloadable ? (
        <DownloadButton
          setId={map.setId}
          title={map.title}
          className='absolute top-[94px] right-3'
        />
      ) : null}
    </div>
  );
}
