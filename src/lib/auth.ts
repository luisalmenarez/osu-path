import 'server-only';

import { apiKey } from '@better-auth/api-key';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';

import { API_KEY_HTTP_PATHS, API_KEY_OPTIONS } from '@/config/api-keys';
import { PASSWORD_MIN_LENGTH } from '@/features/auth/rules';
import { ipAddressOptions } from '@/lib/client-ip';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

/*
 * Better Auth with email and password (standard v2.1, section 9). The session
 * lives in an HttpOnly, SameSite=Lax cookie (Secure over https), and signing
 * out deletes it on the server too. Sign-up is closed unless
 * AUTH_SIGNUP_ENABLED is "true"; users are created with `bun run user:create`.
 */
const betterAuthLog = logger.child({ source: 'better-auth' });

function kindOf(error: Error) {
  const { code, body } = error as { code?: unknown; body?: { code?: unknown } };
  return { name: error.name, code: code ?? body?.code };
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: !env.AUTH_SIGNUP_ENABLED,
    minPasswordLength: PASSWORD_MIN_LENGTH,
  },
  // Only requests through /api/auth are counted (auth.api calls from the
  // server are not), which is why the login form posts there. The counters
  // live in the database so every instance shares them. Sign-in allows 3
  // tries every 10 seconds per IP.
  rateLimit: {
    enabled: env.NODE_ENV === 'production',
    storage: 'database',
  },
  // The client's IP comes only from the header the platform writes
  // (TRUSTED_IP_HEADER, required in production), never from one a client
  // could forge.
  advanced: { ipAddress: ipAddressOptions() },
  // Better Auth's own messages go through pino, with only the kind of each
  // error: its text can carry a query and its arguments.
  logger: {
    log: (level, message, ...args: unknown[]) => {
      const errors = args.filter((arg) => arg instanceof Error).map(kindOf);
      // A key that fails verification is the client's mistake, not an error of ours.
      const as = message.startsWith('Failed to validate API key') ? 'warn' : level;
      betterAuthLog[as]({ errors }, message);
    },
  },
  // API keys for external systems, managed from the terminal for now.
  disabledPaths: API_KEY_HTTP_PATHS,
  // nextCookies lets Server Actions that call auth.api (sign-out) set and
  // clear cookies. It goes last, as Better Auth asks.
  plugins: [apiKey(API_KEY_OPTIONS), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
