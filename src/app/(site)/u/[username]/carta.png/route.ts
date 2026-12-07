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
    // Like the player's data (src/lib/osu-api/server.ts): 15 minutes, here and in the CDN.
    'cache-control': 'public, max-age=900, s-maxage=900, stale-while-revalidate=900',
    'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
  });
}
