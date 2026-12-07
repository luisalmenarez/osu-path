import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { ROUTES } from '@/config/routes';
import { breadcrumbList, type Crumb, inlineJson } from '@/lib/breadcrumbs';
import { env } from '@/lib/env';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { type Locale, localePath } from '@/lib/i18n/locales';
import { cn } from '@/lib/utils';

const focus = 'focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none';

/**
 * Where the page sits: Inicio › AlmeisZ › Cercanos y meta (docs/decisions.md, osu!path 026). The
 * steps after the home page are given with the page last, which is not a link. On a phone only
 * the step above remains, as "‹ AlmeisZ". Search engines get the same steps as a BreadcrumbList.
 */
export function Breadcrumbs({ locale, trail }: { locale: Locale; trail: Crumb[] }) {
  const { t } = getDictionary(locale);
  const crumbs = [{ label: t.nav.home, href: localePath(locale, ROUTES.search) }, ...trail];
  const last = crumbs.length - 1;
  return (
    <>
      <script
        type='application/ld+json'
        // A data block, not a script: the CSP doesn't run it, and inlineJson keeps it closed.
        dangerouslySetInnerHTML={{ __html: inlineJson(breadcrumbList(crumbs, env.SITE_URL)) }}
      />
      <nav aria-label={t.nav.breadcrumb} className='-my-2 min-w-0'>
        <ol className='m-0 flex list-none items-center gap-1 p-0 text-sm font-bold text-muted-foreground'>
          {crumbs.map((crumb, index) => (
            <li
              key={crumb.href}
              // On a phone, only the step above the page.
              className={cn(
                'min-w-0 items-center gap-1',
                index === last - 1 ? 'flex' : 'hidden sm:flex',
              )}
            >
              {index > 0 ? (
                <ChevronRight aria-hidden className='hidden size-4 shrink-0 opacity-60 sm:block' />
              ) : null}
              {index === last ? (
                <span
                  aria-current='page'
                  className='max-w-[min(420px,40vw)] truncate font-extrabold text-foreground'
                >
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className={cn(
                    'inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full no-underline hover:text-primary sm:min-h-8',
                    focus,
                  )}
                >
                  {index === last - 1 ? (
                    <ChevronLeft aria-hidden className='size-4 shrink-0 sm:hidden' />
                  ) : null}
                  <span className='max-w-[70vw] truncate sm:max-w-[240px]'>{crumb.label}</span>
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
