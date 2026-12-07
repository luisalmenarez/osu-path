import 'server-only';

import { handleError, handleNotFound } from '@/api/errors';
import { limitBody } from '@/api/middleware/body-limit';
import { requestContext } from '@/api/middleware/request-context';
import { withDocs } from '@/api/openapi';
import { newRouter } from '@/api/router';
import { healthRoutes } from '@/api/routes/health';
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
  app.onError(handleError);
  app.notFound(handleNotFound);
  return app;
}

/** osu!path has no external consumers yet: only the liveness check (docs/decisions.md, osu!path 015). */
export const api = withDocs(createApi(), { ui: env.NODE_ENV === 'development' }).route(
  '/',
  healthRoutes,
);
