/**
 * The ambient lights and the grain behind every page of the site (docs/design/mockups). The grain
 * is the card's PNG tile on a fixed layer of the viewport: scrolling never repaints it
 * (docs/decisions.md, osu!path 027).
 */
export function AmbientBackground() {
  return (
    <div aria-hidden className='pointer-events-none absolute inset-0 z-0'>
      <div className='absolute -top-[380px] -left-[340px] size-[900px] bg-[radial-gradient(circle,var(--ambient-primary),transparent_62%)]' />
      <div className='absolute top-[260px] -right-[380px] size-[900px] bg-[radial-gradient(circle,var(--ambient-highlight),transparent_62%)]' />
      <div className='absolute top-[1100px] left-[10%] size-[800px] bg-[radial-gradient(circle,var(--ambient-primary),transparent_62%)]' />
      <div className='grain fixed inset-0 opacity-(--grain)' />
    </div>
  );
}
