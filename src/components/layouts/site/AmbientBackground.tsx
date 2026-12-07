import { useId } from 'react';

/** The ambient lights and the grain behind every page of the site (docs/design/mockups). */
export function AmbientBackground() {
  const grain = useId();
  return (
    <div aria-hidden className='pointer-events-none absolute inset-0 z-0'>
      <div className='absolute -top-[380px] -left-[340px] size-[900px] bg-[radial-gradient(circle,var(--ambient-primary),transparent_62%)]' />
      <div className='absolute top-[260px] -right-[380px] size-[900px] bg-[radial-gradient(circle,var(--ambient-highlight),transparent_62%)]' />
      <div className='absolute top-[1100px] left-[10%] size-[800px] bg-[radial-gradient(circle,var(--ambient-primary),transparent_62%)]' />
      <svg width='100%' height='100%' className='absolute inset-0 opacity-(--grain)'>
        <filter id={grain}>
          <feTurbulence
            type='fractalNoise'
            baseFrequency='.85'
            numOctaves={3}
            stitchTiles='stitch'
          />
          <feColorMatrix type='saturate' values='0' />
        </filter>
        <rect width='100%' height='100%' filter={`url(#${grain})`} />
      </svg>
    </div>
  );
}
