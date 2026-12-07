import type { ReactNode } from 'react';

import { NavLink } from '@/components/layouts/NavLink';
import { NAVIGATION } from '@/config/navigation';
import { SITE } from '@/config/site';

interface AppShellProps {
  /** The signed-in person, as the sidebar shows them. */
  user: { name: string; email: string };
  /** The sidebar's last control: the sign-out, which the app composes in. */
  footer: ReactNode;
  children: ReactNode;
}

/**
 * The private area's frame: a sidebar on tablet and desktop, a bar on top of
 * the page on a phone, and the page itself.
 */
export function AppShell({ user, footer, children }: AppShellProps) {
  return (
    <div className='flex min-h-dvh flex-col md:flex-row'>
      <aside className='flex flex-col gap-2 border-b border-sidebar-border bg-sidebar p-3 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:gap-6 md:border-r md:border-b-0 md:p-4'>
        <div className='flex items-center justify-between gap-3 px-1 md:block'>
          <p className='text-base font-semibold text-sidebar-foreground'>{SITE.name}</p>
          <div className='md:hidden'>{footer}</div>
        </div>
        <nav aria-label='Principal' className='-mx-1 overflow-x-auto px-1 md:mx-0 md:px-0'>
          <ul className='flex gap-1 md:flex-col'>
            {NAVIGATION.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <NavLink href={href}>
                  <Icon aria-hidden className='size-4' />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className='mt-auto hidden flex-col gap-3 border-t border-sidebar-border pt-4 md:flex'>
          <div className='min-w-0 px-1'>
            <p className='truncate text-sm font-medium text-sidebar-foreground'>{user.name}</p>
            <p className='truncate text-xs text-muted-foreground'>{user.email}</p>
          </div>
          {footer}
        </div>
      </aside>
      <main className='flex-1 px-4 py-6 md:px-8 md:py-10'>{children}</main>
    </div>
  );
}
