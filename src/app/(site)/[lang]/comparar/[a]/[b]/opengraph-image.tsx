import { renderCompareBanner, renderSiteBanner } from '@/features/profile/card-image';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale } from '@/lib/i18n/locales';

/* The comparison's preview in WhatsApp, Discord and the rest: both cards facing each other. */
const size = { width: 1200, height: 630 };

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const { t } = getDictionary(isLocale(params.lang) ? params.lang : DEFAULT_LOCALE);
  return [{ id: 'versus', alt: t.compare.alt, size, contentType: 'image/png' }];
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ lang: string; a: string; b: string }>;
}) {
  const { lang, a, b } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const load = (segment: string) => {
    const query = playerParamSchema.safeParse(segment);
    return query.success ? getPlayerProfile(query.data) : null;
  };
  const [first, second] = await Promise.all([load(a), load(b)]);
  return first?.status === 'ok' && second?.status === 'ok'
    ? renderCompareBanner([first, second], locale)
    : renderSiteBanner(locale);
}
