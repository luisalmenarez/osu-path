import { createHmac } from 'node:crypto';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { api, createApi, withExampleWebhook } from '@/api/app';
import { isValidSignature, verifySignature } from '@/api/middleware/webhook-signature';
import { withDocs } from '@/api/openapi';
import { EXAMPLE_SIGNATURE_HEADER, exampleWebhook } from '@/api/routes/webhooks-example';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';

const SECRET = 'test-webhook-secret-of-at-least-32-chars';
const app = createApi().route('/', exampleWebhook(SECRET));

const EVENT = JSON.stringify({ id: 'evt_1', type: 'message.received', data: { text: 'hola' } });

function sign(body: string, secret = SECRET): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

function deliver(body: string, signature?: string) {
  return app.request('/api/webhooks/example', {
    method: 'POST',
    body,
    headers: {
      'content-type': 'application/json',
      ...(signature === undefined ? {} : { [EXAMPLE_SIGNATURE_HEADER]: signature }),
    },
  });
}

async function codeOf(response: Response) {
  return ((await response.json()) as { code: string }).code;
}

describe('the example webhook', () => {
  it('accepts an event signed with the shared secret', async () => {
    const response = await deliver(EVENT, sign(EVENT));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ received: true });
  });

  it('refuses a body changed after it was signed', async () => {
    const tampered = EVENT.replace('hola', 'adiós');
    const response = await deliver(tampered, sign(EVENT));
    expect(response.status).toBe(401);
    expect(await codeOf(response)).toBe('invalid_signature');
  });

  it('refuses an event without a signature, or signed with another secret', async () => {
    expect((await deliver(EVENT)).status).toBe(401);
    const other = await deliver(EVENT, sign(EVENT, 'another-secret-of-at-least-32-characters'));
    expect(other.status).toBe(401);
  });

  it('refuses a signature without its prefix', async () => {
    const response = await deliver(EVENT, sign(EVENT).replace('sha256=', ''));
    expect(response.status).toBe(401);
  });

  it('checks the signature before the body: an invalid event that is signed is a 400', async () => {
    const body = JSON.stringify({ id: '', type: 'x', data: {} });
    expect((await deliver(body, 'sha256=00')).status).toBe(401);
    const response = await deliver(body, sign(body));
    expect(response.status).toBe(400);
    expect(await codeOf(response)).toBe('validation_error');
  });

  it("doesn't exist without WEBHOOK_EXAMPLE_SECRET", async () => {
    const response = await api.request('/api/webhooks/example', { method: 'POST', body: EVENT });
    expect(response.status).toBe(404);
  });
});

describe('mounting the example webhook', () => {
  it('mounts it, with its signature scheme in the OpenAPI document, only with a secret', async () => {
    const withSecret = withDocs(createApi(), { ui: false });
    withExampleWebhook(withSecret, SECRET);
    const without = withDocs(createApi(), { ui: false });
    withExampleWebhook(without, undefined);

    expect((await withSecret.request('/api/webhooks/example', { method: 'POST' })).status).toBe(
      401,
    );
    expect((await without.request('/api/webhooks/example', { method: 'POST' })).status).toBe(404);

    const schemes = async (app: typeof withSecret) =>
      Object.keys(
        (
          (await (await app.request('/api/openapi.json')).json()) as {
            components: { securitySchemes: object };
          }
        ).components.securitySchemes,
      );
    expect(await schemes(withSecret)).toContain('webhookSignature');
    expect(await schemes(without)).not.toContain('webhookSignature');
  });

  it('refuses a secret anyone could guess when the route is built', () => {
    for (const secret of ['', 'short']) {
      expect(() => verifySignature({ secret, header: 'x-signature-256' })).toThrow(/32/);
    }
  });
});

describe('the IP limit on /api/webhooks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    env.NODE_ENV = 'test';
    env.TRUSTED_IP_HEADER = undefined;
  });

  it('counts forged requests too: it runs before the signature', async () => {
    env.NODE_ENV = 'production';
    env.TRUSTED_IP_HEADER = 'cf-connecting-ip';
    const counter = vi
      .spyOn(prisma, '$queryRaw')
      .mockResolvedValue([{ count: 601, windowStart: BigInt(Date.now()) }] as never);
    const response = await app.request('/api/webhooks/example', {
      method: 'POST',
      body: EVENT,
      headers: { 'cf-connecting-ip': '203.0.113.7', [EXAMPLE_SIGNATURE_HEADER]: 'sha256=00' },
    });
    expect(response.status).toBe(429);
    expect(counter).toHaveBeenCalledTimes(1);
  });
});

describe('isValidSignature', () => {
  const body = new TextEncoder().encode(EVENT).buffer;
  const good = sign(EVENT).slice('sha256='.length);

  it('takes the hex digest in either case', () => {
    expect(isValidSignature(body, good, SECRET)).toBe(true);
    expect(isValidSignature(body, good.toUpperCase(), SECRET)).toBe(true);
  });

  it('says no, without throwing, to a digest of another length or not hex', () => {
    for (const bad of ['', 'abc', `${good}00`, good.slice(2), 'z'.repeat(64)]) {
      expect(isValidSignature(body, bad, SECRET), bad).toBe(false);
    }
  });
});
