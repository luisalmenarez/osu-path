'use client';

import Image from 'next/image';
import { useState } from 'react';

// The generated art's light, by position: pink and cyan, right, left and center.
const ART_LIGHTS = [
  'bg-[radial-gradient(120%_120%_at_85%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_15%_0%,var(--art-glow-highlight),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_50%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_85%_0%,var(--art-glow-highlight),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_15%_0%,var(--art-glow-primary),transparent_55%)]',
  'bg-[radial-gradient(120%_120%_at_50%_0%,var(--art-glow-highlight),transparent_55%)]',
];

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
 * A beatmap set's cover straight from assets.ppy.sh (no image optimizer: the CSP allows it),
 * filling its box; the generated art if it doesn't load, or for example data without a set (0).
 * Shared by the map cards, the rows of the top plays and a map's page.
 */
export function CoverArt({
  setId,
  index,
  wide = false,
}: {
  setId: number;
  index: number;
  /** The set's wide cover (1800 × 500), for a map's page, instead of the card's. */
  wide?: boolean;
}) {
  const [failed, setFailed] = useState(setId === 0);
  if (failed) return <GeneratedArt index={index} />;
  return (
    <Image
      src={`https://assets.ppy.sh/beatmaps/${setId}/covers/${wide ? 'cover' : 'card'}@2x.jpg`}
      alt=''
      width={wide ? 1800 : 800}
      height={wide ? 500 : 280}
      loading={wide ? 'eager' : undefined}
      unoptimized
      onError={() => setFailed(true)}
      className='block size-full object-cover'
    />
  );
}
