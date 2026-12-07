import 'server-only';

import { z } from 'zod';

import { isTimeZone } from '@/lib/dates';

/*
 * The only reader of process.env in src/ (standard v2.1, section 10). Every
 * variable is validated here, once, when the server starts
 * (src/instrumentation.ts imports this module): a missing or malformed one
 * stops the app at boot, not in the middle of a request. Each variable is
 * documented in .env.example.
 */

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/, error: 'must be a postgres:// URL' });

/** An optional variable: unset and empty (`SENTRY_DSN=` in .env) both mean "not set". */
function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (value === '' ? undefined : value), schema.optional());
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Postgres, for what the instances share: the pace of the calls to osu! and the map catalog
  // (docs/decisions.md, osu!path 016 and 018). Unset: the site works the same, without a catalog.
  DATABASE_URL: optional(postgresUrl),
  // The site's public URL: the base of the link previews and the address the card prints. On a
  // Vercel preview, that deployment's own address (parseEnv).
  SITE_URL: z.url({ protocol: /^https?$/ }),
  // The secret Vercel's cron sends (Authorization: Bearer …); unset, the cron route doesn't exist.
  CRON_SECRET: optional(
    z.string().min(32, 'must be at least 32 characters (openssl rand -hex 32)'),
  ),
  APP_TIMEZONE: z
    .string()
    .default('America/Bogota')
    .refine(isTimeZone, 'must be an IANA time zone, such as America/Bogota'),
  // The osu! OAuth application (osu! → Settings → OAuth), for the API client
  // in src/lib/osu-api.
  OSU_CLIENT_ID: z.string().regex(/^\d+$/, 'must be the numeric client ID of the osu! OAuth app'),
  OSU_CLIENT_SECRET: z.string().min(1, 'is required: the client secret of the osu! OAuth app'),
  // "true" answers the osu! API from fixtures, without the network: E2E and CI.
  OSU_API_MOCK: z.stringbool().default(false),
  // Sentry stays off until this is set (src/instrumentation.ts).
  SENTRY_DSN: optional(z.url()),
  SENTRY_ENVIRONMENT: optional(z.string().min(1)),
});

export type Env = z.infer<typeof schema>;

/**
 * The variables of `source`, validated. The error names each variable that
 * failed and why, never its value: a secret must not reach a log.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // Supabase from Vercel's Marketplace writes its own names: its pooler URL stands in for
  // DATABASE_URL when that isn't set (docs/decisions.md, osu!path 016).
  // A Vercel preview points the card and the link preview at itself, not at production
  // (docs/decisions.md, osu!path 017): VERCEL_URL is that deployment's address.
  const preview = source['VERCEL_ENV'] === 'preview' && source['VERCEL_URL'];
  const result = schema.safeParse({
    ...source,
    DATABASE_URL: source['DATABASE_URL'] || source['POSTGRES_PRISMA_URL'],
    SITE_URL: preview ? `https://${preview}` : source['SITE_URL'],
  });
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `- ${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Invalid environment variables (see .env.example):\n${problems.join('\n')}`);
}

export const env = parseEnv(process.env);
