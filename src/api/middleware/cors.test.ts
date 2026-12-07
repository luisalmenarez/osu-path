import { describe, expect, it } from 'vitest';

import { api, createApi } from '@/api/app';
import { corsFor } from '@/api/middleware/cors';
import { requireSession } from '@/api/middleware/session';

const ALLOWED = 'https://app.example.com';

const open = createApi()
  .use('/v1/*', corsFor([ALLOWED]))
  .get('/v1/things', (c) => c.json([]))
  .get('/v1/private', requireSession, (c) => c.json([]));

function preflight(origin: string): RequestInit {
  return {
    method: 'OPTIONS',
    headers: {
      origin,
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type,x-api-key',
    },
  };
}

describe('CORS', () => {
  it('is closed by default: no origin is allowed', async () => {
    const response = await api.request('/api/v1/me', preflight(ALLOWED));
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    const read = await api.request('/api/v1/me', { headers: { origin: ALLOWED } });
    expect(read.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('answers the preflight of an allowed origin, never with credentials', async () => {
    const response = await open.request('/api/v1/things', preflight(ALLOWED));
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(ALLOWED);
    expect(response.headers.get('access-control-allow-headers')).toContain('x-api-key');
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('lets an allowed origin read responses, errors included', async () => {
    const ok = await open.request('/api/v1/things', { headers: { origin: ALLOWED } });
    expect(ok.headers.get('access-control-allow-origin')).toBe(ALLOWED);
    const error = await open.request('/api/v1/private', { headers: { origin: ALLOWED } });
    expect(error.status).toBe(401);
    expect(error.headers.get('access-control-allow-origin')).toBe(ALLOWED);
    expect(error.headers.get('access-control-expose-headers')).toBe('x-request-id,retry-after');
  });

  it('allows no other origin', async () => {
    const response = await open.request('/api/v1/things', {
      headers: { origin: 'https://evil.example' },
    });
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });
});
