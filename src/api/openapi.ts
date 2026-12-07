import { swaggerUI } from '@hono/swagger-ui';
import type { OpenAPIHono } from '@hono/zod-openapi';

import type { ApiEnv } from '@/api/context';
import { SITE } from '@/config/site';
import { ProblemSchema } from '@/lib/api-errors';

/** Either credential requireSession takes: the session cookie or an API key. */
export const SESSION_SECURITY: Record<string, string[]>[] = [{ session: [] }, { apiKey: [] }];

/** The 429 of every route behind requireSession or rateLimit(). */
export const TOO_MANY_REQUESTS = {
  description:
    'Pasó el límite de peticiones (`too_many_requests`): reintenta después de Retry-After.',
  headers: { 'retry-after': { schema: { type: 'integer' as const }, description: 'Segundos.' } },
  content: { 'application/problem+json': { schema: ProblemSchema } },
};

/** An error response in the OpenAPI document: Problem Details. */
export function problem(description: string) {
  return { description, content: { 'application/problem+json': { schema: ProblemSchema } } };
}

/**
 * The OpenAPI document, written from the same Zod schemas that validate each
 * route: /api/openapi.json. The page to explore it (/api/docs, Swagger UI)
 * exists only when `ui` is on, which is development: in production the route
 * isn't even mounted. It loads Swagger UI from a CDN, and the proxy's CSP
 * doesn't cover /api.
 */
export function withDocs<A extends OpenAPIHono<ApiEnv>>(app: A, { ui }: { ui: boolean }): A {
  app.openAPIRegistry.registerComponent('securitySchemes', 'session', {
    type: 'apiKey',
    in: 'cookie',
    name: 'better-auth.session_token',
    description: 'La sesión de Better Auth. Solo sirve desde el mismo origen de la app.',
  });
  app.openAPIRegistry.registerComponent('securitySchemes', 'apiKey', {
    type: 'apiKey',
    in: 'header',
    name: 'x-api-key',
    description: 'La llave de un sistema externo: bun run apikey:create.',
  });
  app.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: {
      title: `API de ${SITE.name}`,
      version: '1',
      description:
        'Los errores son Problem Details (RFC 9457) con un `code` estable y el `requestId`.',
    },
  });
  if (ui) app.get('/docs', swaggerUI({ url: '/api/openapi.json' }));
  return app;
}
