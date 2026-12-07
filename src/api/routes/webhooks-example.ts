import { createRoute } from '@hono/zod-openapi';
import { z } from 'zod';

import { verifySignature } from '@/api/middleware/webhook-signature';
import { problem, TOO_MANY_REQUESTS } from '@/api/openapi';
import { newRouter } from '@/api/router';

/*
 * An example webhook, mounted only when WEBHOOK_EXAMPLE_SECRET is set
 * (src/api/app.ts): without it the path doesn't exist. A real one copies
 * this file with its sender's header, prefix, payload and its own secret
 * variable (docs/decisions.md, 033). /api/webhooks/* has the per-IP limit
 * (src/api/app.ts), before the signature is checked.
 */

export const EXAMPLE_SIGNATURE_HEADER = 'x-signature-256';

/** The route's security in the OpenAPI document; the scheme is registered below. */
const WEBHOOK_SECURITY = [{ webhookSignature: [] }];

const EventSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .meta({ description: 'Único por evento: con él se ignoran los reenvíos.' }),
    type: z.string().min(1),
    data: z.record(z.string(), z.unknown()),
  })
  .meta({ id: 'WebhookEvent' });

const receive = createRoute({
  method: 'post',
  path: '/webhooks/example',
  tags: ['Webhooks'],
  summary: 'Recibe un evento firmado (ejemplo)',
  description: `El cuerpo va firmado con HMAC-SHA256 y el secreto compartido, en hex y con el prefijo \`sha256=\`, en el header \`${EXAMPLE_SIGNATURE_HEADER}\`.`,
  security: WEBHOOK_SECURITY,
  request: { body: { content: { 'application/json': { schema: EventSchema } }, required: true } },
  responses: {
    202: {
      description: 'Recibido.',
      content: { 'application/json': { schema: z.object({ received: z.literal(true) }) } },
    },
    400: problem('El cuerpo no es un evento válido.'),
    401: problem('Sin firma, o la firma no coincide con el cuerpo: `invalid_signature`.'),
    429: TOO_MANY_REQUESTS,
  },
});

/** The example webhook, signed with `secret`. */
export function exampleWebhook(secret: string) {
  const router = newRouter();
  router.openAPIRegistry.registerComponent('securitySchemes', 'webhookSignature', {
    type: 'apiKey',
    in: 'header',
    name: EXAMPLE_SIGNATURE_HEADER,
    description: 'HMAC-SHA256 del cuerpo crudo con el secreto compartido: `sha256=<hex>`.',
  });
  return router.openapi(
    {
      ...receive,
      middleware: [
        verifySignature({ secret, header: EXAMPLE_SIGNATURE_HEADER, prefix: 'sha256=' }),
      ] as const,
    },
    (c) => {
      const { id, type } = c.req.valid('json');
      c.var.log.info({ eventId: id, eventType: type }, 'webhook received');
      // Answer at once: a sender that waits too long retries. Slow work (writing
      // to the database, calling another service) goes in after() from
      // next/server, keyed on the event's id so a retry isn't processed twice.
      return c.json({ received: true as const }, 202);
    },
  );
}
