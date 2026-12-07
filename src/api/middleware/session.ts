import 'server-only';

import type { Context } from 'hono';
import { csrf } from 'hono/csrf';
import { createMiddleware } from 'hono/factory';

import type { ApiUser, AuthedEnv } from '@/api/context';
import { CALLER_LIMIT, rateLimit } from '@/api/middleware/rate-limit';
import { API_KEY_HEADER } from '@/config/api-keys';
import { AppError, unauthorized } from '@/lib/api-errors';
import { auth } from '@/lib/auth';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';

/*
 * The browser sends the session cookie with every request to the app, also
 * one that a page on another site triggers. A write that rides on the cookie
 * must come from the app's own origin: Hono's csrf() checks Sec-Fetch-Site or
 * Origin for the bodies an HTML form can send (form, multipart, plain text).
 * A JSON body from another origin needs a CORS preflight, which only the
 * origins in CORS_ORIGINS pass, and never with cookies.
 *
 * The origin is the app's public URL, not the request's: behind a proxy or a
 * container platform the request may arrive with an internal host.
 *
 * A request with an API key needs none of this: a page on another site can't
 * make the browser add the header.
 */
const sameOriginWrites = csrf({ origin: new URL(env.BETTER_AUTH_URL).origin });

/** Every request with a key or a session counts against it (src/api/middleware/rate-limit.ts). */
const perCaller = rateLimit<AuthedEnv>(CALLER_LIMIT);

const invalidApiKey = () =>
  new AppError(401, 'invalid_api_key', 'La API key no es válida, venció o fue revocada.');

// A single role until the project adds a role column (src/config/permissions.ts).
const ROLE = 'user';

/** The key's owner, or null for a key that doesn't exist, expired or was disabled. */
async function ownerOfKey(key: string): Promise<{ user: ApiUser; keyId: string } | null> {
  const result = await auth.api.verifyApiKey({ body: { key } });
  if (!result.valid || !result.key) {
    // verifyApiKey answers "invalid" for any error, a database outage too. The
    // 401 stands only if the database answers; otherwise this throws: a 500
    // that onError logs and reports, not a key the integrator thinks revoked.
    await prisma.$queryRaw`SELECT 1`;
    return null;
  }
  const owner = await prisma.user.findUnique({
    where: { id: result.key.referenceId },
    select: { id: true, name: true, email: true },
  });
  return owner ? { user: { ...owner, role: ROLE }, keyId: result.key.id } : null;
}

async function fromApiKey(c: Context<AuthedEnv>, key: string) {
  const owner = await ownerOfKey(key);
  if (!owner) throw invalidApiKey();
  c.set('user', owner.user);
  c.set('credential', { type: 'api-key', keyId: owner.keyId });
}

async function fromSessionCookie(c: Context<AuthedEnv>) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw unauthorized();
  const { id, name, email } = session.user;
  c.set('user', { id, name, email, role: ROLE });
  c.set('credential', { type: 'session', sessionId: session.session.id });
}

/**
 * A route that needs a caller: a system with its API key (x-api-key), or a
 * signed-in user with the session cookie. 401 without either. When the key
 * is there, it is the only credential looked at. Then the caller's rate
 * limit applies (CALLER_LIMIT). Leaves the user in
 * `c.var.user`; every route behind it still checks the permission
 * (requirePermission) and that the user may act on that very record.
 */
export const requireSession = createMiddleware<AuthedEnv>(async (c, next) => {
  // An empty header is no key: some clients send it with an unset variable.
  const key = c.req.header(API_KEY_HEADER)?.trim();
  if (key) {
    await fromApiKey(c, key);
    await perCaller(c, next);
    return;
  }
  await fromSessionCookie(c);
  await sameOriginWrites(c, async () => {
    await perCaller(c, next);
  });
});
