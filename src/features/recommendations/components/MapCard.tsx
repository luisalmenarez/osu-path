'use client';

import Image from 'next/image';
import { useState } from 'react';

import { decimal, integer } from '@/lib/format';

/** What a card shows of a recommended map. */
export type MapCardData = {
  key: string;
  setId: number;
  beatmapId: number;
  title: string;
  version: string;
  mods: string[];
  stars: number;
  refPp: number;
  /** A second chip, by list: the skill it asks ("Speed 41 %") or how many tops have it. */
  chip?: string;
};

// The generated art's light, by position: pink and cyan, right, left and center.
const ART_LIGHTS = [
  'bg-[radial-gradient(120%_120%_at_85%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_15%_0%,var(--art-glow-highlight),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_50%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_85%_0%,var(--art-glow-highlight),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_15%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_50%_0%,var(--art-glow-highlight),transparent_55%)]',
];
const chipClass =
  'absolute top-3 rounded-full border border-scrim-line bg-scrim px-[11px] py-[5px] text-[13px] font-extrabold text-art-ink backdrop-blur-[10px]';

/** A slider and its hit circles: the art of the mockup, for a set whose cover doesn't load. */
function GeneratedArt({ index }: { index: number }) {
  return (
    <div className={`absolute inset-0 ${ART_LIGHTS[index % ART_LIGHTS.length]}`}>
      <svg
        viewBox='0 0 360 150'
        preserveAspectRatio='xMidYMid slice'
        width='100%'
        height='100%'
        aria-hidden
      >
        <path
          d='M70 104 C 140 40, 220 130, 292 48'
          fill='none'
          stroke='var(--art-ink)'
          strokeOpacity='.14'
          strokeWidth='30'
          strokeLinecap='round'
        />
        <path
          d='M70 104 C 140 40, 220 130, 292 48'
          fill='none'
          stroke='var(--art-ink)'
          strokeOpacity='.45'
          strokeWidth='2'
          strokeDasharray='2 8'
          strokeLinecap='round'
        />
        <circle
          cx='292'
          cy='48'
          r='20'
          fill='none'
          stroke='var(--art-ink)'
          strokeOpacity='.75'
          strokeWidth='3'
        />
        <circle
          cx='70'
          cy='104'
          r='33'
          fill='none'
          stroke='var(--art-ink)'
          strokeOpacity='.4'
          strokeWidth='2'
        />
        <circle cx='70' cy='104' r='22' fill='var(--art-ink)' fillOpacity='.92' />
        <text
          x='70'
          y='111'
          textAnchor='middle'
          fontFamily='var(--font-fredoka)'
          fontWeight='700'
          fontSize='20'
          fill='var(--art)'
        >
          {index + 1}
        </text>
      </svg>
    </div>
  );
}

/**
 * A recommended map (docs/design/mockups/jugador.html), with the set's real cover straight from
 * assets.ppy.sh and a gradient over it so the chips read; the generated art if it doesn't load.
 */
export function MapCard({ map, index }: { map: MapCardData; index: number }) {
  // Example data (the home's preview) has no set: straight to the generated art.
  const [failed, setFailed] = useState(map.setId === 0);
  return (
    <a
      href={`https://osu.ppy.sh/beatmapsets/${map.setId}#osu/${map.beatmapId}`}
      target='_blank'
      rel='noreferrer'
      className='group tile flex flex-col overflow-hidden text-foreground no-underline transition-[transform,box-shadow,border-color] duration-250 ease-(--ease-out-soft) hover:-translate-y-1.5 hover:border-primary hover:shadow-[var(--tile-shadow),0_24px_60px_-24px_var(--glow-primary)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none'
    >
      <div className='relative h-[150px] overflow-hidden bg-art'>
        <div className='absolute inset-0 transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.07]'>
          {failed ? (
            <GeneratedArt index={index} />
          ) : (
            <Image
              src={`https://assets.ppy.sh/beatmaps/${map.setId}/covers/card@2x.jpg`}
              alt=''
              width={800}
              height={280}
              unoptimized
              onError={() => setFailed(true)}
              className='size-full object-cover'
            />
          )}
          <div className='absolute inset-0 bg-[linear-gradient(180deg,var(--scrim),transparent_55%)]' />
        </div>
        {map.chip ? <span className={`${chipClass} left-3`}>{map.chip}</span> : null}
        <span className={`${chipClass} right-3`}>{map.mods.join(' ') || 'NM'}</span>
      </div>
      <div className='flex flex-col gap-1 px-[18px] pt-4 pb-[18px]'>
        <div className='truncate text-[17px] font-extrabold'>{map.title}</div>
        <div className='truncate text-sm text-muted-foreground'>{map.version}</div>
        <div className='mt-2.5 flex items-center justify-between'>
          <span className='text-sm font-extrabold text-highlight'>
            {decimal.format(map.stars)}★ con mods
          </span>
          <span className='font-heading text-2xl font-bold text-primary'>
            {integer.format(map.refPp)} pp
          </span>
        </div>
      </div>
    </a>
  );
}
