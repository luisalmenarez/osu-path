import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localePath } from '@/lib/i18n/locales';
import { requestLocale } from '@/lib/i18n/request';

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDictionary(await requestLocale()).t.errors.notFoundTitle };
}

/** Any address without a page, in the language of the request: back to the site's home. */
export default async function NotFound() {
  const locale = await requestLocale();
  const { t } = getDictionary(locale);
  return (
    <main className='mx-auto flex min-h-dvh max-w-4xl items-center p-4'>
      <EmptyState
        icon={SearchX}
        title={t.errors.notFound}
        description={t.errors.notFoundText}
        action={
          <Button asChild>
            <Link href={localePath(locale, ROUTES.search)}>{t.errors.goHome}</Link>
          </Button>
        }
      />
    </main>
  );
}
