import { getSessionCookie } from 'better-auth/cookies';
import { type NextRequest, NextResponse } from 'next/server';

import { loginPathFor, requiresSession } from '@/features/auth/rules';
import {
  contentSecurityPolicy,
  newNonce,
  NONCE_HEADER,
  sentryOriginOf,
} from '@/lib/content-security-policy';
import { publicEnv } from '@/lib/env-public';

const SENTRY_ORIGIN = sentryOriginOf(publicEnv.NEXT_PUBLIC_SENTRY_DSN);

/**
 * Lets the request through with this request's Content-Security-Policy: on the
 * response for the browser, and on the request for Next, which reads the
 * nonce from it and puts it on its own scripts. The root layout reads it from
 * `x-nonce` for next-themes' script.
 */
function withPolicy(request: NextRequest): NextResponse {
  const nonce = newNonce();
  const policy = contentSecurityPolicy({
    nonce,
    dev: publicEnv.NODE_ENV === 'development',
    https: request.nextUrl.protocol === 'https:',
    sentryOrigin: SENTRY_ORIGIN,
  });
  const headers = new Headers(request.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set('content-security-policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

/**
 * Every page gets its Content-Security-Policy. Before that, a coarse filter: a
 * page that needs a session, requested without the session cookie, goes to
 * the login. It only looks at the cookie, never validates it, and it is never
 * the barrier (standard v2.1, section 9): every layout, loader, Server Action
 * and API endpoint checks the session itself.
 */
export default function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  if (requiresSession(pathname) && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL(loginPathFor(`${pathname}${search}`), request.url));
  }
  return withPolicy(request);
}

export const config = {
  matcher: [
    // Every page. Not the API (JSON, no document to protect; each route checks
    // its own session), Next's assets, nor the files in public/.
    '/((?!api/|_next/static/|_next/image|.*\\.(?:ico|png|jpg|jpeg|svg|webp|txt|xml|woff2?)$).*)',
  ],
};
