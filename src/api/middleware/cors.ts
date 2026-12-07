import { cors } from 'hono/cors';
import { createMiddleware } from 'hono/factory';

/**
 * CORS for the origins in CORS_ORIGINS, closed when the list is empty: then
 * no response carries Access-Control-Allow-Origin, and a browser on another
 * origin can't read any. Only browsers enforce it; a server, n8n or a mobile
 * app calls without it. Never with credentials: a page on another origin
 * authenticates with an API key, never with the session cookie.
 */
export function corsFor(origins: readonly string[]) {
  if (origins.length === 0) return createMiddleware(async (_c, next) => next());
  return cors({
    origin: [...origins],
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowHeaders: ['content-type', 'x-api-key', 'x-request-id'],
    exposeHeaders: ['x-request-id', 'retry-after'],
    credentials: false,
    maxAge: 600,
  });
}
