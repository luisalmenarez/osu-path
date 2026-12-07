import 'server-only';

import { handleError, handleNotFound } from '@/api/errors';
import { limitBody } from '@/api/middleware/body-limit';
import { corsFor } from '@/api/middleware/cors';
import { IP_LIMIT, rateLimit } from '@/api/middleware/rate-limit';
import { requestContext } from '@/api/middleware/request-context';
import { withDocs } from '@/api/openapi';
import { newRouter } from '@/api/router';
import { healthRoutes } from '@/api/routes/health';
import { meRoutes } from '@/api/routes/me';
import { exampleWebhook } from '@/api/routes/webhooks-example';
import { auth } from '@/lib/auth';
import { env } from '@/lib/env';

/*
 * The API: everything consumed from outside the app (webhooks, n8n, mobile
 * apps, client integrations). The app's own screens write with Server
 * Actions and read with loaders, never through here (docs/decisions.md, 030).
 * Next hands every /api request to this app (src/app/api/[[...route]]/route.ts).
 */

/** Bodies above this are refused with a 413 before any handler reads them. */
const MAX_BODY_BYTES = 1024 * 1024;

/** The API without its routes: what every request goes through. */
export function createApi() {
  const app = newRouter().basePath('/api');
  app.use(...requestContext, limitBody(MAX_BODY_BYTES));
  app.use('/v1/*', corsFor(env.CORS_ORIGINS));
  // Before any credential or signature is checked: a burst of made-up keys or
  // forged webhooks stops here, while signed events never wait on a counter.
  app.use('/v1/*', rateLimit(IP_LIMIT));
  app.use('/webhooks/*', rateLimit(IP_LIMIT));
  app.onError(handleError);
  app.notFound(handleNotFound);
  return app;
}

export const api = withDocs(createApi(), { ui: env.NODE_ENV === 'development' })
  // The API key plugin's endpoints stay closed, whatever a new version adds:
  // keys are managed from the terminal (docs/decisions.md, 031).
  .all('/auth/api-key/*', handleNotFound)
  // Better Auth's own handler, so its rate limit applies (docs/decisions.md, 015).
  .on(['GET', 'POST'], '/auth/*', (c) => auth.handler(c.req.raw))
  .route('/', healthRoutes)
  .route('/', meRoutes);

/** Closed by default: the example webhook exists only with its secret. */
export function withExampleWebhook(
  app: { route: (path: string, router: ReturnType<typeof exampleWebhook>) => unknown },
  secret: string | undefined,
): void {
  if (secret) app.route('/', exampleWebhook(secret));
}

withExampleWebhook(api, env.WEBHOOK_EXAMPLE_SECRET);
