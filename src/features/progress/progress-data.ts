import 'server-only';

import { cache } from 'react';

import { calendarDay, localDateOf } from '@/lib/dates';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { getPrisma } from '@/lib/prisma';

import type { Day } from './rules';

/** Today in APP_TIMEZONE (YYYY-MM-DD): the day the snapshots are kept by. */
export const progressToday = () => localDateOf(new Date(), env.APP_TIMEZONE);

/**
 * A player's daily snapshots, oldest first, only what the page draws. Public: osu! stats anyone
 * can see. 'off' without a database, 'unavailable' when it fails. Once per request.
 */
export const getHistory = cache(async (userId: number) => {
  if (!env.DATABASE_URL) return { status: 'off' as const };
  try {
    const rows = await getPrisma().playerSnapshot.findMany({
      where: { userId },
      orderBy: { day: 'asc' },
      select: { day: true, pp: true, globalRank: true, countryRank: true },
    });
    const days: Day[] = rows.map((row) => ({ ...row, day: calendarDay(row.day) }));
    return { status: 'ok' as const, days };
  } catch (error) {
    logger.warn(
      { errorName: error instanceof Error ? error.name : typeof error },
      'player history unavailable',
    );
    return { status: 'unavailable' as const };
  }
});
