import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { ME_COOKIE } from '@/config/routes';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { decodeMe } from '@/lib/me';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';
import { getPrisma } from '@/lib/prisma';

import { practiceKey, toPracticePlay } from './rules';
import type { PracticeMap } from './schema';

/*
 * The practice lists (docs/decisions.md, osu!path 033): in Postgres by osu! ID. Without a
 * database, or when it fails, null: the pages then keep the list in the browser (localStorage).
 */

/** A player's list, newest first; null when the database isn't there to ask. */
export const getPracticeList = cache(async (userId: number): Promise<PracticeMap[] | null> => {
  if (!env.DATABASE_URL) return null;
  try {
    return await getPrisma().practiceMap.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        beatmapId: true,
        setId: true,
        mods: true,
        title: true,
        artist: true,
        version: true,
        status: true,
      },
    });
  } catch (error) {
    logger.warn(
      { errorName: error instanceof Error ? error.name : 'unknown' },
      'practice list unavailable',
    );
    return null;
  }
});

/**
 * What a page needs for its "Practicar" buttons: who "mi perfil" is, whether their list is in the
 * database ("db") or in the browser ("local"), and the keys already in it. Once per request.
 */
export const getPracticeContext = cache(async () => {
  const me = decodeMe((await cookies()).get(ME_COOKIE)?.value);
  const list = me ? await getPracticeList(me.id) : null;
  return {
    meId: me?.id ?? null,
    mode: !me || list ? ('db' as const) : ('local' as const),
    saved: list?.map(practiceKey) ?? [],
  };
});

export type PracticeContext = Awaited<ReturnType<typeof getPracticeContext>>;

/**
 * A player's practice page: who they are, their list (null: in the browser) and the plays that
 * decide each status. The same three calls as the recent plays, and shared with them in the cache.
 */
export const getPracticePage = cache(async (query: string) => {
  try {
    const user = await osu.getUser(
      /^\d+$/.test(query) ? { id: Number(query) } : { username: query },
    );
    if (!user) return { status: 'not-found' as const };
    const [list, top, recent] = await Promise.all([
      getPracticeList(user.id),
      osu.getBestScores(user.id),
      osu.getRecentScores(user.id),
    ]);
    return {
      status: 'ok' as const,
      player: { id: user.id, username: user.username },
      list,
      plays: [
        ...top.map((score) => toPracticePlay(score, false)),
        ...recent.map((score) => toPracticePlay(score, true)),
      ],
      // osu!'s accuracy of the player: their top's, weighted like the pp.
      topAccuracy: user.statistics.hit_accuracy / 100,
    };
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
});
