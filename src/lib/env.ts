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

/**
 * A comma-separated list of origins (scheme, host and port, as a browser
 * sends them in Origin). Empty is an empty list. No wildcards.
 */
const origins = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .pipe(
    z.array(
      z
        .url({ protocol: /^https?$/, error: 'each one must be an http(s) origin' })
        .refine(
          (origin) => URL.canParse(origin) && new URL(origin).origin === origin,
          'each one must be just an origin, such as https://app.example.com: no path, no trailing slash',
        ),
    ),
  );

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: postgresUrl,
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, 'must be at least 32 characters (openssl rand -base64 32)'),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    AUTH_SIGNUP_ENABLED: z.stringbool().default(false),
    APP_TIMEZONE: z
      .string()
      .default('America/Bogota')
      .refine(isTimeZone, 'must be an IANA time zone, such as America/Bogota'),
    // The header where the hosting platform writes the client's IP, which a
    // client can't forge there (docs/decisions.md, 032). Unset: no IP is read.
    TRUSTED_IP_HEADER: optional(
      z
        .string()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'must be a header name, such as cf-connecting-ip'),
    ),
    // The origins whose browser pages may call /api/v1 (src/api/middleware/cors.ts).
    CORS_ORIGINS: origins,
    // The secret of the example webhook; unset, /api/webhooks/example doesn't exist.
    WEBHOOK_EXAMPLE_SECRET: optional(
      z.string().min(32, 'must be at least 32 characters (openssl rand -hex 32)'),
    ),
    // The osu! OAuth application (osu! → Settings → OAuth), for the API client
    // in src/features/osu-api.
    OSU_CLIENT_ID: z.string().regex(/^\d+$/, 'must be the numeric client ID of the osu! OAuth app'),
    OSU_CLIENT_SECRET: z.string().min(1, 'is required: the client secret of the osu! OAuth app'),
    // "true" answers the osu! API from fixtures, without the network: E2E and CI.
    OSU_API_MOCK: z.stringbool().default(false),
    // Sentry stays off until this is set (src/instrumentation.ts).
    SENTRY_DSN: optional(z.url()),
    SENTRY_ENVIRONMENT: optional(z.string().min(1)),
  })
  // Without it, Better Auth can't tell clients apart and every login shares
  // one counter: one client could lock everyone out (docs/decisions.md, 032).
  .refine((vars) => vars.NODE_ENV !== 'production' || vars.TRUSTED_IP_HEADER !== undefined, {
    path: ['TRUSTED_IP_HEADER'],
    message: "is required in production: the header where the platform writes the client's IP",
  });

export type Env = z.infer<typeof schema>;

/**
 * The variables of `source`, validated. The error names each variable that
 * failed and why, never its value: a secret must not reach a log.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `- ${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Invalid environment variables (see .env.example):\n${problems.join('\n')}`);
}

export const env = parseEnv(process.env);
