'use server';

import { cookies } from 'next/headers';

import { ME_COOKIE } from '@/config/routes';
import { trackPlayer, untrackPlayer } from '@/lib/player-history';
import { parseFormData } from '@/lib/validation';

import { decodeMe, encodeMe } from './rules';
import { meSchema } from './schema';

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * "Este soy yo": keeps the player in this browser for a year. There are no accounts (osu!path
 * 015): it is a preference, like the language, so anyone may say they are anyone. The page
 * renders again with the new header. From then on the daily cron snapshots the player (osu!path
 * 030).
 */
export async function rememberMe(formData: FormData): Promise<void> {
  const input = parseFormData(formData, meSchema);
  if (input.fieldErrors) return;
  (await cookies()).set(ME_COOKIE, encodeMe(input.data), {
    path: '/',
    maxAge: YEAR_SECONDS,
    sameSite: 'lax',
    httpOnly: true,
  });
  trackPlayer(input.data);
}

/**
 * "Dejar de ser este jugador": the header goes back to having no player, and the cron stops
 * following the one the cookie named (their history stays).
 */
export async function forgetMe(): Promise<void> {
  const jar = await cookies();
  const me = decodeMe(jar.get(ME_COOKIE)?.value);
  jar.delete(ME_COOKIE);
  if (me) untrackPlayer(me.id);
}
