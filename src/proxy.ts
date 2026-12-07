import { getSessionCookie } from 'better-auth/cookies';
import { type NextRequest, NextResponse } from 'next/server';

import { isSitePath } from '@/config/routes';
import { loginPathFor, requiresSession } from '@/features/auth/rules';
import {
  contentSecurityPolicy,
  newNonce,
  NONCE_HEADER,
  sentryOriginOf,
} from '@/lib/content-security-policy';
import { publicEnv } from '@/lib/env-public';
import {
  DEFAULT_LOCALE,
  isLocale,
  type Locale,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  LOCALE_PARAM,
  localePath,
  negotiateLocale,
  splitLocale,
} from '@/lib/i18n/locales';

const SENTRY_ORIGIN = sentryOriginOf(publicEnv.NEXT_PUBLIC_SENTRY_DSN);
const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * Lets the request through with this request's Content-Security-Policy: on the
 * response for the browser, and on the request for Next, which reads the
 * nonce from it and puts it on its own scripts. The root layout reads it from
 * `x-nonce` for next-themes' script.
 */
function withPolicy(request: NextRequest, locale: Locale, rewrite?: URL): NextResponse {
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
  headers.set(LOCALE_HEADER, locale);
  const response = rewrite
    ? NextResponse.rewrite(rewrite, { request: { headers } })
    : NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

/**
 * The site's language (docs/decisions.md, osu!path 014). Spanish has no prefix: its pages are
 * served from /es inside, and /es/… goes to the same path without it. English is under /en.
 * Without a prefix, the saved choice (cookie) or, the first time, the browser's language decides;
 * ?lang= is the switch: it saves the choice and goes to the same page in that language.
 */
function routeLocale(request: NextRequest): NextResponse | { locale: Locale; rewrite?: URL } {
  const { pathname, searchParams } = request.nextUrl;
  const { prefix, path } = splitLocale(pathname);
  if (prefix === null && !isSitePath(path)) return { locale: DEFAULT_LOCALE };

  const go = (locale: Locale) => {
    const url = request.nextUrl.clone();
    url.pathname = localePath(locale, path);
    url.searchParams.delete(LOCALE_PARAM);
    return url;
  };
  const asked = searchParams.get(LOCALE_PARAM);
  if (isLocale(asked)) {
    const response = NextResponse.redirect(go(asked));
    response.cookies.set(LOCALE_COOKIE, asked, {
      path: '/',
      maxAge: YEAR_SECONDS,
      sameSite: 'lax',
    });
    return response;
  }
  if (prefix === DEFAULT_LOCALE) return NextResponse.redirect(go(DEFAULT_LOCALE));
  if (prefix) return { locale: prefix };

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : negotiateLocale(request.headers.get('accept-language'));
  if (locale !== DEFAULT_LOCALE) return NextResponse.redirect(go(locale));
  const inside = request.nextUrl.clone();
  inside.pathname = `/${DEFAULT_LOCALE}${path === '/' ? '' : path}`;
  return { locale: DEFAULT_LOCALE, rewrite: inside };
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
  const routed = routeLocale(request);
  if (routed instanceof NextResponse) return routed;
  return withPolicy(request, routed.locale, routed.rewrite);
}

export const config = {
  matcher: [
    // Every page. Not the API (JSON, no document to protect; each route checks
    // its own session), Next's assets, nor the files in public/.
    '/((?!api/|_next/static/|_next/image|.*\\.(?:ico|png|jpg|jpeg|svg|webp|txt|xml|woff2?)$).*)',
  ],
};
