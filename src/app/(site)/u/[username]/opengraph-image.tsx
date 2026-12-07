import { renderPlayerCard, renderSiteBanner } from '@/features/profile/card-image';
import { getPlayerProfile } from '@/features/profile/profile-data';
import { playerParamSchema } from '@/features/profile/schema';

/* The link's preview in WhatsApp, Discord and the rest: the card laid out wide. */
export const alt = 'Carta de jugador de osu!path';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const query = playerParamSchema.safeParse((await params).username);
  const result = query.success ? await getPlayerProfile(query.data) : null;
  return result?.status === 'ok' ? renderPlayerCard('banner', result) : renderSiteBanner();
}
