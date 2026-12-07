import { createRoute } from '@hono/zod-openapi';
import { z } from 'zod';

import { newRouter } from '@/api/router';

const health = createRoute({
  method: 'get',
  path: '/health',
  tags: ['Sistema'],
  summary: 'La app responde',
  description:
    'Liveness: responde sin tocar la base de datos ni otra dependencia, para que un monitor distinga "la app está caída" de "una dependencia está caída".',
  responses: {
    200: {
      description: 'La app está arriba.',
      content: { 'application/json': { schema: z.object({ status: z.literal('ok') }) } },
    },
  },
});

export const healthRoutes = newRouter().openapi(health, (c) =>
  c.json({ status: 'ok' as const }, 200),
);
