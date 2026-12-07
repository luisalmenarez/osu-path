import 'server-only';

import { createMiddleware } from 'hono/factory';
import { requestId } from 'hono/request-id';

import type { ApiEnv } from '@/api/context';
import { logger } from '@/lib/logger';

/**
 * The request's id and logger. The caller's x-request-id is kept when it is a
 * sane one (letters, digits, `_`, `-`, `=`; up to 100 characters), so a client
 * can follow its call through the logs; otherwise a new one. It goes back in
 * the response's x-request-id.
 */
export const requestContext = [
  requestId({ limitLength: 100 }),
  createMiddleware<ApiEnv>(async (c, next) => {
    c.set(
      'log',
      logger.child({ requestId: c.var.requestId, method: c.req.method, path: c.req.path }),
    );
    await next();
  }),
] as const;
