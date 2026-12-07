import 'server-only';

import { logger } from '@/lib/logger';
import { getPrisma } from '@/lib/prisma';

import { RATE_LIMIT } from './client';
import { createRateLimiter, createSharedRateLimiter, type RateLimiter } from './rate-limit';

/*
 * The pace of the calls to osu!, in Postgres, so every serverless instance counts against the
 * same bucket of 80 that refills one call a second (docs/decisions.md, osu!path 016).
 */

const BUCKET = 'osu-api';
const PER_MS = RATE_LIMIT.limit / RATE_LIMIT.windowMs;

/**
 * Takes a token in one statement, refilled for the time since the last count, and answers the
 * tokens left: below 0, the call has a slot in line and waits for it. Two instances at once
 * can't both take the last token: the row is locked for the statement.
 */
async function reserve(): Promise<number> {
  const now = Date.now();
  const [row] = await getPrisma().$queryRaw<{ tokens: number }[]>`
    INSERT INTO osu_rate_buckets (name, tokens, updated_ms)
    VALUES (${BUCKET}, ${RATE_LIMIT.burst - 1}, ${now})
    ON CONFLICT (name) DO UPDATE SET
      tokens = LEAST(
        ${RATE_LIMIT.burst}::float8,
        osu_rate_buckets.tokens
          + GREATEST(0, ${now}::bigint - osu_rate_buckets.updated_ms) * ${PER_MS}::float8
      ) - 1,
      updated_ms = GREATEST(osu_rate_buckets.updated_ms, ${now}::bigint)
    RETURNING tokens`;
  if (!row) throw new Error('osu_rate_buckets returned no row');
  return Number(row.tokens);
}

/** The app's limiter: shared through Postgres, or the instance's own if the store fails. */
export function sharedOsuLimiter(): RateLimiter {
  return createSharedRateLimiter({
    reserve,
    perMs: PER_MS,
    fallback: createRateLimiter(RATE_LIMIT),
    onError: (error) =>
      logger.warn(
        { errorName: error instanceof Error ? error.name : typeof error },
        'osu! rate bucket unavailable: pacing this instance alone',
      ),
  });
}
