import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';

/*
 * Security headers on every response, pages, API and assets alike (standard
 * v2.1, section 10; OWASP HTTP Headers Cheat Sheet). The
 * Content-Security-Policy isn't here: it needs a nonce per request, so it is
 * set in src/proxy.ts. X-XSS-Protection is never sent: OWASP warns it can
 * create vulnerabilities.
 */
const securityHeaders = [
  // No `preload` until every subdomain is verified on https.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // For browsers without CSP frame-ancestors.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Off whatever the app doesn't use; a project that needs one opens it here.
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // A private app: nothing is indexed. A public site removes this for its pages.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework.
  poweredByHeader: false,
  // Players' avatars and beatmap covers, through Next's image optimizer (same origin for the CSP).
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'a.ppy.sh' },
      { protocol: 'https', hostname: 'assets.ppy.sh', pathname: '/beatmaps/**' },
      { protocol: 'https', hostname: 'osu.ppy.sh', pathname: '/images/**' },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // The browser's Sentry needs the DSN at build time. A DSN is public by
  // design; src/lib/env-public.ts reads it.
  env: {
    NEXT_PUBLIC_SENTRY_DSN: process.env['SENTRY_DSN'] ?? '',
  },
};

/*
 * Sentry's build step. Source maps are uploaded only with SENTRY_AUTH_TOKEN,
 * SENTRY_ORG and SENTRY_PROJECT, and deleted after the upload: they never ship
 * with the app.
 */
const uploadSourceMaps = Boolean(process.env['SENTRY_AUTH_TOKEN']);

export default withSentryConfig(nextConfig, {
  org: process.env['SENTRY_ORG'],
  project: process.env['SENTRY_PROJECT'],
  authToken: process.env['SENTRY_AUTH_TOKEN'],
  silent: !uploadSourceMaps,
  sourcemaps: { disable: !uploadSourceMaps, deleteSourcemapsAfterUpload: true },
  telemetry: false,
});
