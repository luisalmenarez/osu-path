import { SiteHeader } from '@/components/layouts/site/SiteHeader';
import { PlayerSearch } from '@/features/profile/components/PlayerSearch';

/** The player's page while the osu! API answers, with the shape of each block. */
export default function PlayerLoading() {
  const block = 'tile motion-safe:animate-pulse';
  return (
    <>
      <SiteHeader>
        <PlayerSearch variant='header' />
      </SiteHeader>
      <main
        aria-busy
        className='relative z-[1] mx-auto flex max-w-[1344px] flex-col gap-12 px-4 pt-9 pb-[72px] sm:px-8'
      >
        <span role='status' className='sr-only'>
          Cargando el perfil…
        </span>
        <div className='grid grid-cols-1 gap-4 min-[1001px]:grid-cols-12'>
          <div
            className={`${block} h-[640px] rounded-card min-[1001px]:col-span-5 min-[1001px]:row-span-4`}
          />
          <div className={`${block} h-[640px] min-[1001px]:col-span-4 min-[1001px]:row-span-4`} />
          {['stars', 'bpm', 'length', 'ceiling'].map((card) => (
            <div key={card} className={`${block} h-[148px] min-[1001px]:col-span-3`} />
          ))}
        </div>
        <div className='grid grid-cols-[repeat(auto-fit,minmax(min(210px,100%),1fr))] gap-3.5'>
          {['1', '2', '3', '4', '5'].map((play) => (
            <div key={play} className={`${block} h-[140px]`} />
          ))}
        </div>
      </main>
    </>
  );
}
