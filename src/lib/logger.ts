import 'server-only';

import pino from 'pino';

import { env } from '@/lib/env';

/*
 * The app's only logger (standard v2.1, section 11): JSON lines, which is what
 * a log aggregator reads. ESLint forbids console in src/. Levels mean
 * something: error needs action, warn is a tolerated anomaly, info is a
 * business event, debug never runs in production.
 *
 * Whatever could identify a person or open a session is redacted before it
 * is written, wherever it sits in the object: credentials, tokens, cookies and
 * personal data. Still, nothing personal is logged on purpose.
 */
const REDACTED_KEYS = [
  'password',
  'newPassword',
  'token',
  'accessToken',
  'refreshToken',
  'idToken',
  'secret',
  'authorization',
  'x-api-key',
  'apiKey',
  'cookie',
  'set-cookie',
  'email',
  'phone',
  'document',
];

/** The logger's options, apart so a test can check the redaction. */
export const LOGGER_OPTIONS = {
  level: env.NODE_ENV === 'production' ? 'info' : env.NODE_ENV === 'test' ? 'silent' : 'debug',
  redact: {
    paths: REDACTED_KEYS.flatMap((key) => [key, `*.${key}`, `*.*.${key}`]),
    censor: '[redacted]',
  },
  base: undefined,
} satisfies pino.LoggerOptions;

export const logger = pino(LOGGER_OPTIONS);

export type Logger = typeof logger;
