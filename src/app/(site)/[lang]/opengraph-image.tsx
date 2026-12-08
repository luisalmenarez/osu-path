import { renderSiteBanner } from '@/features/profile/card-image';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale } from '@/lib/i18n/locales';

/*
 * The site's preview (the home page, /mapas and every page without an image of its own): the
 * banner in the page's language. The player and comparison pages have their own.
 */
const size = { width: 1200, height: 630 };

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const { t } = getDictionary(isLocale(params.lang) ? params.lang : DEFAULT_LOCALE);
  return [{ id: 'site', alt: t.site.homeTitle, size, contentType: 'image/png' }];
}

export default async function OpenGraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return renderSiteBanner(isLocale(lang) ? lang : DEFAULT_LOCALE);
}
