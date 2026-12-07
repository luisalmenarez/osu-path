'use server';

import { cookies } from 'next/headers';

import { ME_COOKIE } from '@/config/routes';
import { parseFormData } from '@/lib/validation';

import { encodeMe } from './rules';
import { meSchema } from './schema';

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * "Este soy yo": keeps the player in this browser for a year. There are no accounts (osu!path
 * 015): it is a preference, like the language, so anyone may say they are anyone. The page
 * renders again with the new header.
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
}

/** "Dejar de ser este jugador": the header goes back to having no player. */
export async function forgetMe(): Promise<void> {
  (await cookies()).delete(ME_COOKIE);
}
