import { timingSafeEqual } from 'node:crypto';

import { createRoute } from '@hono/zod-openapi';
import { z } from 'zod';

import { problem } from '@/api/openapi';
import { newRouter } from '@/api/router';
import { AppError } from '@/lib/api-errors';

const dbPing = createRoute({
  method: 'get',
  path: '/cron/db-ping',
  tags: ['Sistema'],
  summary: 'Mantiene despierta la base y toma la foto del día',
  description:
    'La llama el cron diario de Vercel (vercel.json) con `Authorization: Bearer <CRON_SECRET>`. Hace una consulta mínima para que Supabase (plan gratis) no pause la base por inactividad, y toma la foto del día de los jugadores seguidos ("Este soy yo"): dos llamadas a osu! por jugador.',
  responses: {
    200: {
      description: 'La base respondió.',
      content: {
        'application/json': {
          schema: z.object({
            status: z.literal('ok'),
            snapshots: z.number().int().meta({ description: 'Fotos tomadas en esta corrida.' }),
            pending: z
              .number()
              .int()
              .meta({ description: 'Jugadores seguidos que se quedaron sin foto hoy.' }),
          }),
        },
      },
    },
    401: problem('Falta el secreto del cron, o no es el correcto (`unauthorized`).'),
  },
});

/** Compares in constant time, so a wrong secret can't be guessed by how long the check takes. */
function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Daily = { ping: () => Promise<unknown>; snapshot: () => Promise<Snapshots> };
type Snapshots = { snapshots: number; pending: number };

/**
 * The daily cron that keeps Supabase awake (docs/decisions.md, osu!path 017): a free project
 * pauses after a week without activity, and then the site's shared limiter and the deploy's
 * migrations fail. It also takes the tracked players' snapshot of the day (osu!path 030). Mounted
 * only with its secret and a database.
 */
export function cronRoutes(secret: string, { ping, snapshot }: Daily) {
  return newRouter().openapi(dbPing, async (c) => {
    const header = c.req.header('authorization') ?? '';
    if (!sameSecret(header, `Bearer ${secret}`)) {
      throw new AppError(401, 'unauthorized', 'Falta el secreto del cron.');
    }
    await ping();
    return c.json({ status: 'ok' as const, ...(await snapshot()) }, 200);
  });
}
