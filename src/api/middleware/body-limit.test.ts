import { describe, expect, it } from 'vitest';

import { createApi } from '@/api/app';
import { limitBody } from '@/api/middleware/body-limit';

const app = createApi()
  .use('/echo', limitBody(10))
  .post('/echo', async (c) => c.text(await c.req.text()));

/** A body sent in chunks, with no Content-Length, as a streaming client sends it. */
function chunked(...parts: string[]): RequestInit {
  const encoder = new TextEncoder();
  return {
    method: 'POST',
    body: new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(encoder.encode(part));
        controller.close();
      },
    }),
    // @ts-expect-error: Node needs it for a streamed body; the DOM types don't list it.
    duplex: 'half',
  };
}

describe('limitBody', () => {
  it('passes a body under the limit to the handler', async () => {
    const response = await app.request('/api/echo', { method: 'POST', body: 'hola' });
    expect(await response.text()).toBe('hola');
  });

  it('refuses a declared length over the limit with a 413', async () => {
    const response = await app.request('/api/echo', { method: 'POST', body: 'x'.repeat(11) });
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: 'content_too_large' });
  });

  it('reads a chunked body under the limit and hands it on whole', async () => {
    const response = await app.request('/api/echo', chunked('ho', 'la'));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('hola');
  });

  it('refuses a chunked body as soon as it passes the limit', async () => {
    const response = await app.request('/api/echo', chunked('x'.repeat(6), 'x'.repeat(6)));
    expect(response.status).toBe(413);
  });

  it('lets an empty streamed body through', async () => {
    const response = await app.request('/api/echo', chunked());
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });
});
