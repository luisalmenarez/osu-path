import 'server-only';

import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';

import type { ApiEnv, ApiUser, Credential } from '@/api/context';
import { AppError } from '@/lib/api-errors';
import { clientIp } from '@/lib/client-ip';
import { env } from '@/lib/env';
import { hit, MAX_WINDOW_SECONDS } from '@/lib/rate-limit';

/*
 * A fixed-window limit per caller, counted in rate_limits (src/lib/rate-limit.ts).
 *
 * Who is counted:
 * - the API key, or the user of a session, once requireSession has run;
 * - otherwise the client's IP, read only from TRUSTED_IP_HEADER, the same
 *   way Better Auth reads it (src/lib/client-ip.ts);
 * - otherwise nobody: a header the client could forge never names the counter.
 *
 * On by default in production only, like Better Auth's limit (015).
 */

export interface RateLimitRule {
  /** Names the counter: two routes with the same name share it. */
  name: string;
  max: number;
  /** Up to 60 (MAX_WINDOW_SECONDS). */
  windowSeconds: number;
}

/** Every authenticated API request, per key or per user (src/api/middleware/session.ts). */
export const CALLER_LIMIT: RateLimitRule = { name: 'caller', max: 300, windowSeconds: 60 };

/** Every request to /api/v1, per IP, before any credential is checked (src/api/app.ts). */
export const IP_LIMIT: RateLimitRule = { name: 'ip', max: 600, windowSeconds: 60 };

function callerOf(c: Context): string | null {
  const credential = c.get('credential') as Credential | undefined;
  if (credential?.type === 'api-key') return `key:${credential.keyId}`;
  // Per user, not per session: more sessions don't buy more requests.
  if (credential?.type === 'session') return `user:${(c.get('user') as ApiUser).id}`;
  const ip = clientIp(c.req.raw);
  return ip ? `ip:${ip}` : null;
}

/** A 429 in Problem Details, with Retry-After, once the caller passes `rule.max`. */
export function rateLimit<E extends ApiEnv = ApiEnv>(
  rule: RateLimitRule,
  { enabled }: { enabled?: boolean } = {},
) {
  if (rule.windowSeconds > MAX_WINDOW_SECONDS) {
    throw new Error(
      `rateLimit "${rule.name}": windows up to ${MAX_WINDOW_SECONDS} s (src/lib/rate-limit.ts)`,
    );
  }
  return createMiddleware<E>(async (c, next) => {
    const on = enabled ?? env.NODE_ENV === 'production';
    const caller = on ? callerOf(c) : null;
    if (!caller) return next();
    const windowMs = rule.windowSeconds * 1000;
    const now = Date.now();
    const { count, windowStart } = await hit(`api:${rule.name}:${caller}`, windowMs, now);
    if (count <= rule.max) return next();
    const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
    throw new AppError(
      429,
      'too_many_requests',
      `Demasiadas peticiones. Intenta de nuevo en ${retryAfter} s.`,
      undefined,
      { 'retry-after': String(retryAfter) },
    );
  });
}
