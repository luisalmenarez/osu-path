import { OpenAPIHono } from '@hono/zod-openapi';

import type { ApiEnv } from '@/api/context';
import { inSpanish, problemResponse, validationError } from '@/lib/api-errors';

/**
 * A router of the API. Every route is declared with createRoute(): its Zod
 * schemas validate the request and also write the OpenAPI document. Input
 * that fails them is a 400 in Problem Details, with Zod's messages in Spanish.
 */
export function newRouter() {
  return new OpenAPIHono<ApiEnv>({
    defaultHook: (result, c) => {
      if (result.success) return;
      // The validator passes the parsed input as `data`, though this hook's type leaves it out.
      const input: unknown = 'data' in result ? result.data : undefined;
      return problemResponse(validationError(inSpanish(result.error, input)), c.var.requestId);
    },
  });
}
