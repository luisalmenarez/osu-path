import { createMiddleware } from 'hono/factory';

import { AppError } from '@/lib/api-errors';

const tooLarge = () =>
  new AppError(413, 'content_too_large', 'El cuerpo de la petición es demasiado grande.');

/**
 * Refuses a body over `maxBytes` with a 413 before any handler reads it.
 *
 * Hono's bodyLimit() does the same, but when there is no Content-Length (an
 * empty POST, a chunked upload) it rebuilds the request with
 * `new Request(request, …)`, and Next's request is another class that the
 * global Request can't copy: every such request ended in a 500. This one
 * rebuilds it from its URL, method and headers.
 */
export function limitBody(maxBytes: number) {
  return createMiddleware(async (c, next) => {
    const raw = c.req.raw;
    if (!raw.body) return next();

    const declared = raw.headers.get('content-length');
    if (declared !== null && !raw.headers.has('transfer-encoding')) {
      if (Number(declared) > maxBytes) throw tooLarge();
      return next();
    }

    // No declared length: read it, and stop as soon as it passes the limit.
    const reader = raw.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw tooLarge();
      }
      chunks.push(value);
    }
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    c.req.raw = new Request(raw.url, {
      method: raw.method,
      headers: raw.headers,
      body: size > 0 ? body : null,
    });
    await next();
  });
}
