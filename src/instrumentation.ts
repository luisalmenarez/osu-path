import * as Sentry from '@sentry/nextjs';

import { SENTRY_DATA_COLLECTION, SENTRY_TRACES_SAMPLE_RATE } from '@/config/sentry';

/**
 * Runs once when the server starts. Importing env validates every variable,
 * so a missing one stops the app at boot (src/lib/env.ts). Sentry starts only
 * when SENTRY_DSN is set; until then every Sentry call is a no-op.
 */
export async function register(): Promise<void> {
  // eslint-disable-next-line no-restricted-properties -- Next's own runtime flag, read before env loads.
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { env } = await import('@/lib/env');
  if (!env.SENTRY_DSN) return;
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? env.NODE_ENV,
    dataCollection: SENTRY_DATA_COLLECTION,
    tracesSampleRate: SENTRY_TRACES_SAMPLE_RATE,
  });
}

/** Server errors (Server Components, Route Handlers, Server Actions) go to Sentry. */
export const onRequestError = Sentry.captureRequestError;
