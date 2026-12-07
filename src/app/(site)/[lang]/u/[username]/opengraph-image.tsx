import { renderPlayerCard, renderSiteBanner } from '@/features/profile/card-image';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale } from '@/lib/i18n/locales';

/* The link's preview in WhatsApp, Discord and the rest: the card laid out wide, in the page's language. */
const size = { width: 1200, height: 630 };

/** One image, with its alt text in the page's language. */
export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const { t } = getDictionary(isLocale(params.lang) ? params.lang : DEFAULT_LOCALE);
  return [{ id: 'card', alt: t.card.alt, size, contentType: 'image/png' }];
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ lang: string; username: string }>;
}) {
  const { lang, username } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const query = playerParamSchema.safeParse(username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  return result?.status === 'ok'
    ? renderPlayerCard('banner', result, locale)
    : renderSiteBanner(locale);
}
