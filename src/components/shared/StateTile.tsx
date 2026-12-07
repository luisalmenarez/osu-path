import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** A notice with the look of the page: not found, too few scores, osu! down. */
export function StateTile({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className='tile flex animate-rise flex-col items-center gap-3 px-6 py-12 text-center'>
      <Icon aria-hidden className='size-9 text-primary' />
      <h2 className='m-0 text-2xl font-semibold'>{title}</h2>
      <p className='m-0 max-w-md text-muted-foreground'>{children}</p>
    </section>
  );
}
