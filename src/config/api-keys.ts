import type { apiKey } from '@better-auth/api-key';

/*
 * API keys for the systems that call the API: n8n, integrations, a client's
 * backend (docs/decisions.md, 031). Shared by the app (src/lib/auth.ts) and
 * the terminal script that manages them (scripts/api-key.ts), so both hash
 * and store keys the same way.
 */

/** The header a system sends its key in. */
export const API_KEY_HEADER = 'x-api-key';

/** Days a key lasts unless it is created with another value. */
export const API_KEY_DEFAULT_DAYS = 90;

export const API_KEY_OPTIONS = {
  apiKeyHeaders: API_KEY_HEADER,
  // Easy to spot in a leaked file, and for a secret scanner.
  defaultPrefix: 'ak_',
  // A key never becomes a session: pages and Server Actions stay cookie-only.
  // The API checks keys itself (src/api/middleware/session.ts).
  enableSessionForAPIKeys: false,
  // The API counts each key itself, in rate_limits (src/api/middleware/rate-limit.ts).
  rateLimit: { enabled: false },
  keyExpiration: { defaultExpiresIn: API_KEY_DEFAULT_DAYS * 24 * 60 * 60, maxExpiresIn: 365 },
  // The Prisma model is ApiKey (table api_keys).
  schema: { apikey: { modelName: 'apiKey' } },
} satisfies Parameters<typeof apiKey>[0];

/**
 * The plugin's HTTP endpoints for creating, reading and revoking keys. They
 * are off (Better Auth's disabledPaths) until a project builds a screen to
 * manage keys; meanwhile keys are managed from the terminal.
 */
export const API_KEY_HTTP_PATHS = [
  '/api-key/create',
  '/api-key/get',
  '/api-key/list',
  '/api-key/update',
  '/api-key/delete',
];
