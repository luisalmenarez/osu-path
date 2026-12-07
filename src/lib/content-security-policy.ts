/*
 * The Content-Security-Policy of every page (standard v2.1, section 10). The
 * proxy (src/proxy.ts) builds it per request with a new nonce, which Next reads
 * back from the request's header and puts on its own scripts; the root layout
 * passes it to next-themes for its inline script. A nonce needs a page
 * rendered per request, so the root layout reads it and every page is dynamic.
 */

/** The mirrors' origins: each answers with CORS and redirects to the next one in its pair. */
const MIRROR_ORIGINS = [
  'https://osu.direct',
  'https://storage.osu.direct',
  'https://api.nerinyan.moe',
  'https://dl.nerinyan.moe',
];

/** The request header where the proxy leaves the nonce for the root layout. */
export const NONCE_HEADER = 'x-nonce';

export interface PolicyContext {
  /** This request's nonce, from `newNonce`. */
  nonce: string;
  /** `next dev`: React rebuilds server errors with eval while developing. */
  dev: boolean;
  /** Whether the request came over https. */
  https: boolean;
  /** Where the browser's Sentry sends its events, or null while Sentry is off. */
  sentryOrigin: string | null;
}

/**
 * The policy for one request.
 *
 * - Scripts run only with the nonce, and whatever those load ('strict-dynamic':
 *   Next's chunks). 'self' is for browsers without 'strict-dynamic', which
 *   ignore it otherwise.
 * - Styles allow 'unsafe-inline' and no nonce: React writes style attributes,
 *   and a nonce doesn't cover attributes (next to one, 'unsafe-inline' is
 *   ignored).
 * - Nothing may frame the app, and the app frames nothing.
 * - Insecure requests are upgraded only over https: over http (next start on
 *   localhost, CI) it would send every asset to https.
 *
 * A project that adds a third party (a captcha, analytics, a CDN) adds its
 * origin here, to the directive it needs, and the CSP guard of the E2E suite
 * fails until it does.
 */
export function contentSecurityPolicy({ nonce, dev, https, sentryOrigin }: PolicyContext): string {
  const directives: [string, ...string[]][] = [
    ['default-src', "'self'"],
    [
      'script-src',
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    ['style-src', "'self'", "'unsafe-inline'"],
    // osu! avatars and beatmap covers load straight from osu!, without Next's image optimizer.
    ['img-src', "'self'", 'data:', 'blob:', 'https://a.ppy.sh', 'https://assets.ppy.sh'],
    ['font-src', "'self'"],
    // The .osz mirrors the browser downloads from, with the hosts they redirect to
    // (src/features/recommendations/download.ts, docs/decisions.md osu!path 019).
    ['connect-src', "'self'", ...MIRROR_ORIGINS, ...(sentryOrigin ? [sentryOrigin] : [])],
    ['frame-src', "'none'"],
    ['worker-src', "'self'"],
    ['manifest-src', "'self'"],
    ['object-src', "'none'"],
    ['base-uri', "'none'"],
    ['form-action', "'self'"],
    ['frame-ancestors', "'none'"],
    ...(https ? [['upgrade-insecure-requests'] as [string]] : []),
  ];
  return directives.map((directive) => directive.join(' ')).join('; ');
}

/** A new nonce: 128 random bits in base64, the form Next reads from the header. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/** The origin a Sentry DSN sends to (https://o1.ingest.sentry.io), or null without a valid one. */
export function sentryOriginOf(dsn: string | undefined): string | null {
  if (!dsn) return null;
  try {
    const url = new URL(dsn);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : null;
  } catch {
    return null;
  }
}
