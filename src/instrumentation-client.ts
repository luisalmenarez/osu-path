// Before anything parses with Zod in the browser: see the module.
import '@/lib/zod-jitless';

import * as Sentry from '@sentry/nextjs';

import { SENTRY_DATA_COLLECTION, SENTRY_TRACES_SAMPLE_RATE } from '@/config/sentry';
import { publicEnv } from '@/lib/env-public';

// Runs in the browser before the app is interactive. Sentry starts only when
// the build had SENTRY_DSN (next.config.ts maps it to NEXT_PUBLIC_SENTRY_DSN).
if (publicEnv.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: publicEnv.NEXT_PUBLIC_SENTRY_DSN,
    dataCollection: SENTRY_DATA_COLLECTION,
    tracesSampleRate: SENTRY_TRACES_SAMPLE_RATE,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
