import { cardFileName } from '@/features/profile/card-content';
import { renderPlayerCard } from '@/features/profile/card-image';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';

/*
 * The player's card as a PNG, 1080 × 1350: what "Descargar mi carta" saves and "Compartir" sends.
 * A file of the page, not an API, so it lives next to it (docs/decisions.md, osu!path 010).
 */
export async function GET(_request: Request, { params }: RouteContext<'/u/[username]/carta.png'>) {
  const query = playerParamSchema.safeParse((await params).username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  if (result?.status === 'unavailable') {
    return new Response('osu! no responde. Intenta de nuevo en unos minutos.', { status: 503 });
  }
  if (result?.status !== 'ok') {
    return new Response('Ese jugador no tiene carta.', { status: 404 });
  }
  const name = cardFileName(result.player.username);
  return renderPlayerCard('card', result, {
    // pp and ranks change with each play: an hour is fresh enough, and the CDN keeps it.
    'cache-control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
  });
}
