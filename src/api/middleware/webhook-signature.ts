import { createHmac, timingSafeEqual } from 'node:crypto';

import { createMiddleware } from 'hono/factory';

import { AppError } from '@/lib/api-errors';

export interface SignatureOptions {
  /** The secret shared with the sender: never in the code, always from env.ts. */
  secret: string;
  /** The header the sender signs in, such as x-hub-signature-256 (Meta). */
  header: string;
  /** What comes before the hex digest in that header, such as `sha256=`. */
  prefix?: string;
}

/** The shortest shared secret accepted: 32 characters (openssl rand -hex 32 gives 64). */
export const MIN_SECRET_LENGTH = 32;

const invalidSignature = () =>
  new AppError(401, 'invalid_signature', 'La firma del webhook no coincide con el cuerpo.');

/** Whether `signature` is the HMAC-SHA256 of `body` with `secret`, compared in constant time. */
export function isValidSignature(body: ArrayBuffer, signature: string, secret: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(Buffer.from(body)).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

/**
 * A webhook's signature: the HMAC-SHA256 of the raw body, as the sender
 * computed it with the shared secret (docs/decisions.md, 033). It is checked
 * on the exact bytes that arrived, before anything parses them, and a request
 * without it or with a wrong one is a 401. Hono keeps the body it read, so
 * the route's validator and handler can still read it as JSON.
 *
 * It proves who sent the body, not that it is the first time: senders retry,
 * so a handler that writes keys on the event's id and ignores repeats.
 */
export function verifySignature({ secret, header, prefix = '' }: SignatureOptions) {
  // An empty or short secret would let anyone sign: refuse it when the route is built.
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`verifySignature: the secret needs at least ${MIN_SECRET_LENGTH} characters`);
  }
  return createMiddleware(async (c, next) => {
    const sent = c.req.header(header);
    if (!sent?.startsWith(prefix)) throw invalidSignature();
    const body = await c.req.arrayBuffer();
    if (!isValidSignature(body, sent.slice(prefix.length), secret)) throw invalidSignature();
    await next();
  });
}
