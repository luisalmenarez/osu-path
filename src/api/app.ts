import 'server-only';

import { handleError, handleNotFound } from '@/api/errors';
import { limitBody } from '@/api/middleware/body-limit';
import { requestContext } from '@/api/middleware/request-context';
import { withDocs } from '@/api/openapi';
import { newRouter } from '@/api/router';
import { cronRoutes } from '@/api/routes/cron';
import { healthRoutes } from '@/api/routes/health';
import { env } from '@/lib/env';
import { snapshotTracked } from '@/lib/player-history';
import { getPrisma } from '@/lib/prisma';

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

/**
 * osu!path has no external consumers yet (docs/decisions.md, osu!path 015): the liveness check,
 * and the daily cron that keeps the database awake and takes the tracked players' snapshots when there are its secret and a database.
 */
export const api = withDocs(createApi(), { ui: env.NODE_ENV === 'development' }).route(
  '/',
  healthRoutes,
);

/** Mounts the cron only when it can run: with its secret and a database to ping. */
export function withCron(
  app: { route: (path: string, router: ReturnType<typeof cronRoutes>) => unknown },
  secret: string | undefined,
  hasDatabase: boolean,
): void {
  if (secret && hasDatabase) {
    app.route(
      '/',
      cronRoutes(secret, {
        ping: () => getPrisma().$queryRaw`SELECT 1`,
        snapshot: () => snapshotTracked(),
      }),
    );
  }
}

withCron(api, env.CRON_SECRET, Boolean(env.DATABASE_URL));
