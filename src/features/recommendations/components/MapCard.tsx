'use client';

import { CoverArt } from '@/components/shared/CoverArt';

import { DownloadButton } from './DownloadButton';

/** What a card shows of a recommended map. */
export type MapCardData = {
  key: string;
  setId: number;
  beatmapId: number;
  title: string;
  version: string;
  mods: string[];
  /** Stars with mods, written in the page's language: "4,78★ con mods". */
  stars: string;
  /** Reference pp, written: "131 pp". */
  pp: string;
  /** A second chip, by list: the skill it asks ("Speed 41 %") or how many tops have it. */
  chip?: string;
};

const chipClass =
  'absolute top-3 rounded-full border border-scrim-line bg-scrim px-[11px] py-[5px] text-[13px] font-extrabold text-art-ink backdrop-blur-[10px]';

/**
 * A recommended map (docs/design/mockups/jugador.html), with the set's real cover straight from
 * assets.ppy.sh and a gradient over it so the chips read; the generated art if it doesn't load.
 * The card links to the map on osu!; the download button sits on the cover, beside the link and
 * not inside it (a button can't live in a link).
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
    <div className='group tile relative flex flex-col overflow-hidden transition-[transform,box-shadow,border-color] duration-250 ease-(--ease-out-soft) hover:-translate-y-1.5 hover:border-primary hover:shadow-[var(--tile-shadow),0_24px_60px_-24px_var(--glow-primary)] has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/60'>
      <a
        href={`https://osu.ppy.sh/beatmapsets/${map.setId}#osu/${map.beatmapId}`}
        target='_blank'
        rel='noreferrer'
        className='flex flex-1 flex-col text-foreground no-underline focus-visible:outline-none'
      >
        <div className='relative h-[150px] overflow-hidden bg-art'>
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
            <span className='font-heading text-2xl font-bold text-primary'>{map.pp}</span>
          </div>
        </div>
      </a>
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
