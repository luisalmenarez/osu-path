import { z } from 'zod';

/*
 * The browser's side of src/lib/env.ts: the values Next inlines into the
 * client bundle at build time. Only NEXT_PUBLIC_* lives here, and never a
 * secret: anyone can read it. Each one is written out in full
 * (process.env.NEXT_PUBLIC_X), because that is what Next replaces.
 */
const schema = z.object({
  // Inlined by Next too: "development" under next dev.
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  // Mapped from SENTRY_DSN in next.config.ts. A DSN is public by design.
  NEXT_PUBLIC_SENTRY_DSN: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.url().optional(),
  ),
});

export const publicEnv = schema.parse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
});
