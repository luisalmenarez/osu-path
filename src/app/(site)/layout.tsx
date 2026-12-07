import type { ReactNode } from 'react';

import { AmbientBackground } from '@/components/layouts/site/AmbientBackground';

/** The public site (the search and the player): ambient background and the footer's notice. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className='relative min-h-dvh overflow-clip bg-background text-foreground'>
      <AmbientBackground />
      {children}
      <footer className='relative z-[1] border-t border-border'>
        <p className='mx-auto max-w-[1344px] px-4 py-6 text-sm text-muted-foreground sm:px-8'>
          osu!path es un proyecto de código abierto de la comunidad. Datos de la API pública de
          osu!. No está afiliado a osu! ni a ppy.
        </p>
      </footer>
    </div>
  );
}
