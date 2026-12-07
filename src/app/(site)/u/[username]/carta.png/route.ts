import { cardFileName } from '@/features/profile/card-content';
import { renderPlayerCard } from '@/features/profile/card-image';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_LOCALE, isLocale, LOCALE_PARAM } from '@/lib/i18n/locales';

/*
 * The player's card as a PNG, 1080 × 1350: what "Descargar mi carta" saves and "Compartir" sends.
 * A file of the page, not an API, so it lives next to it (docs/decisions.md, osu!path 010).
 */
export async function GET(request: Request, { params }: RouteContext<'/u/[username]/carta.png'>) {
  // The language of the page that asks for it (?lang=en); the file name stays the same.
  const lang = new URL(request.url).searchParams.get(LOCALE_PARAM);
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const { t } = getDictionary(locale);
  const query = playerParamSchema.safeParse((await params).username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status === 'unavailable') {
    return new Response(t.card.unavailable, { status: 503 });
  }
  if (result?.status !== 'ok') {
    return new Response(t.card.notFound, { status: 404 });
  }
  const name = cardFileName(result.player.username);
  return renderPlayerCard('card', result, locale, {
    // Like the player's data (src/lib/osu-api/server.ts): 15 minutes, here and in the CDN.
    'cache-control': 'public, max-age=900, s-maxage=900, stale-while-revalidate=900',
    'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
  });
}
