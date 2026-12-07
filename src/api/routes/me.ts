import { createRoute } from '@hono/zod-openapi';
import { z } from 'zod';

import { requireSession } from '@/api/middleware/session';
import { problem, SESSION_SECURITY, TOO_MANY_REQUESTS } from '@/api/openapi';
import { newRouter } from '@/api/router';

const me = createRoute({
  method: 'get',
  path: '/v1/me',
  tags: ['Cuenta'],
  summary: 'La persona autenticada',
  security: SESSION_SECURITY,
  middleware: [requireSession] as const,
  responses: {
    200: {
      description: 'Solo los campos que un cliente necesita, nunca el registro.',
      content: {
        'application/json': {
          schema: z.object({ id: z.string(), name: z.string(), email: z.email() }),
        },
      },
    },
    401: problem('Sin sesión ni API key válida: `unauthorized` o `invalid_api_key`.'),
    429: TOO_MANY_REQUESTS,
  },
});

export const meRoutes = newRouter().openapi(me, (c) => {
  const { id, name, email } = c.var.user;
  return c.json({ id, name, email }, 200);
});
