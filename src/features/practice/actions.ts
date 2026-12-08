'use server';

import { refresh } from 'next/cache';
import { cookies } from 'next/headers';

import { ME_COOKIE } from '@/config/routes';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { decodeMe } from '@/lib/me';
import { getPrisma } from '@/lib/prisma';
import { parseFormData } from '@/lib/validation';

import { practiceKeySchema, practiceStatusSchema, practiceTargetSchema } from './schema';

/*
 * The practice list's writes (docs/decisions.md, osu!path 033). The list is always "mi perfil"'s:
 * its osu! ID comes from the cookie, never from the form. There are no accounts (osu!path 015),
 * so it is as open as that cookie. "local" asks the browser to keep the change itself: there is
 * no database, or it failed.
 */

type Result = { ok: true } | { ok: false; reason: 'no-me' | 'invalid' | 'local' };

/** Runs a write on "mi perfil"'s list; the page renders again with it. */
async function write(run: (userId: number) => Promise<unknown>): Promise<Result> {
  const me = decodeMe((await cookies()).get(ME_COOKIE)?.value);
  if (!me) return { ok: false, reason: 'no-me' };
  if (!env.DATABASE_URL) return { ok: false, reason: 'local' };
  try {
    await run(me.id);
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'unknown';
    logger.warn({ errorName }, 'practice list write failed');
    return { ok: false, reason: 'local' };
  }
  refresh();
  return { ok: true };
}

const INVALID: Result = { ok: false, reason: 'invalid' };

/** "Practicar": saves the map, with its difficulty and mods, in "mi perfil"'s list. */
export async function addToPractice(formData: FormData): Promise<Result> {
  const input = parseFormData(formData, practiceTargetSchema);
  if (input.fieldErrors) return INVALID;
  const map = input.data;
  return write((userId) => {
    const key = { userId, beatmapId: map.beatmapId, mods: map.mods };
    return getPrisma().practiceMap.upsert({
      where: { userId_beatmapId_mods: key },
      create: { ...map, userId, status: null },
      update: { setId: map.setId, title: map.title, artist: map.artist, version: map.version },
      select: { beatmapId: true },
    });
  });
}

/** Takes a map out of "mi perfil"'s list. */
export async function removeFromPractice(formData: FormData): Promise<Result> {
  const input = parseFormData(formData, practiceKeySchema);
  if (input.fieldErrors) return INVALID;
  const { beatmapId, mods } = input.data;
  return write((userId) =>
    getPrisma().practiceMap.deleteMany({ where: { userId, beatmapId, mods } }),
  );
}

/** Sets a map's status by hand, or back to the one the site works out (AUTO). */
export async function setPracticeStatus(formData: FormData): Promise<Result> {
  const input = parseFormData(formData, practiceStatusSchema);
  if (input.fieldErrors) return INVALID;
  const { beatmapId, mods, status } = input.data;
  return write((userId) =>
    getPrisma().practiceMap.updateMany({
      where: { userId, beatmapId, mods },
      data: { status: status === 'AUTO' ? null : status },
    }),
  );
}
