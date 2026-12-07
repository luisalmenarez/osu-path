'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface NavLinkProps {
  href: string;
  /** The link's icon and label, rendered on the server. */
  children: ReactNode;
}

/** A sidebar link, marked as the current page when its section is open. */
export function NavLink({ href, children }: NavLinkProps) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring focus-visible:outline-none md:min-h-9',
        current && 'bg-sidebar-accent text-sidebar-accent-foreground',
      )}
    >
      {children}
    </Link>
  );
}
