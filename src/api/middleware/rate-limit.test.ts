import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, createApi } from '@/api/app';
import type { Credential } from '@/api/context';
import { IP_LIMIT, rateLimit } from '@/api/middleware/rate-limit';
import { requireSession } from '@/api/middleware/session';
import { auth } from '@/lib/auth';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';

/** rate_limits in memory: the same fixed window as the SQL statement. */
function fakeTable() {
  const rows = new Map<string, { count: number; windowStart: number }>();
  const query = vi.spyOn(prisma, '$queryRaw').mockImplementation((async (
    _strings: TemplateStringsArray,
    key: string,
    now: number,
    expiredBefore: number,
  ) => {
    const row = rows.get(key);
    const next =
      !row || row.windowStart <= expiredBefore
        ? { count: 1, windowStart: now }
        : { ...row, count: row.count + 1 };
    rows.set(key, next);
    return [{ count: next.count, windowStart: BigInt(next.windowStart) }];
  }) as never);
  return { rows, query };
}

const RULE = { name: 'test', max: 2, windowSeconds: 60 };

/** A route behind the limit, called as `credential` (as if requireSession had run). */
function appAs(credential?: Credential) {
  return createApi()
    .use('/limited', async (c, next) => {
      if (credential) {
        c.set('credential' as never, credential as never);
        c.set('user' as never, { id: 'user-1' } as never);
      }
      await next();
    })
    .use('/limited', rateLimit(RULE, { enabled: true }))
    .get('/limited', (c) => c.json({ ok: true }));
}

const KEY: Credential = { type: 'api-key', keyId: 'key-1' };

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-11-09T12:00:00Z'), toFake: ['Date'] }));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  env.TRUSTED_IP_HEADER = undefined;
  env.NODE_ENV = 'test';
});

describe('rateLimit', () => {
  it('lets a caller through up to the limit, then answers 429 with Retry-After', async () => {
    const { rows } = fakeTable();
    const app = appAs(KEY);
    expect((await app.request('/api/limited')).status).toBe(200);
    expect((await app.request('/api/limited')).status).toBe(200);
    vi.setSystemTime(new Date('2026-11-09T12:00:20Z'));
    const refused = await app.request('/api/limited');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('40');
    expect(await refused.json()).toMatchObject({ status: 429, code: 'too_many_requests' });
    expect([...rows.keys()]).toEqual(['api:test:key:key-1']);
  });

  it('starts over when the window ends', async () => {
    fakeTable();
    const app = appAs(KEY);
    for (let i = 0; i < 3; i++) await app.request('/api/limited');
    vi.setSystemTime(new Date('2026-11-09T12:01:00Z'));
    expect((await app.request('/api/limited')).status).toBe(200);
  });

  it('counts each key apart, and a session by its user: more sessions buy nothing', async () => {
    const { rows } = fakeTable();
    await appAs(KEY).request('/api/limited');
    await appAs({ type: 'api-key', keyId: 'key-2' }).request('/api/limited');
    await appAs({ type: 'session', sessionId: 's-1' }).request('/api/limited');
    await appAs({ type: 'session', sessionId: 's-2' }).request('/api/limited');
    expect(Object.fromEntries([...rows].map(([key, row]) => [key, row.count]))).toEqual({
      'api:test:key:key-1': 1,
      'api:test:key:key-2': 1,
      'api:test:user:user-1': 2,
    });
  });

  it('refuses a window longer than the table keeps a counter for', () => {
    expect(() => rateLimit({ name: 'hourly', max: 10, windowSeconds: 3600 })).toThrow(/60 s/);
  });

  it('never counts by a header the client could forge: no TRUSTED_IP_HEADER, no IP', async () => {
    const { query } = fakeTable();
    const response = await appAs().request('/api/limited', {
      headers: { 'x-forwarded-for': '1.2.3.4', 'cf-connecting-ip': '1.2.3.4' },
    });
    expect(response.status).toBe(200);
    expect(query).not.toHaveBeenCalled();
  });

  it('counts an anonymous caller by the IP in TRUSTED_IP_HEADER', async () => {
    env.TRUSTED_IP_HEADER = 'cf-connecting-ip';
    const { rows } = fakeTable();
    const app = appAs();
    const from = (ip: string) =>
      app.request('/api/limited', {
        headers: { 'cf-connecting-ip': ip, 'x-forwarded-for': '9.9.9.9' },
      });
    await from('1.2.3.4');
    await from('1.2.3.4');
    expect((await from('1.2.3.4')).status).toBe(429);
    expect((await from('5.6.7.8')).status).toBe(200);
    expect([...rows.keys()]).toEqual(['api:test:ip:1.2.3.4', 'api:test:ip:5.6.7.8']);
  });

  it('is off outside production unless asked for', async () => {
    const { query } = fakeTable();
    const app = createApi()
      .use('/limited', rateLimit(RULE))
      .get('/limited', (c) => c.json({ ok: true }));
    for (let i = 0; i < 5; i++) expect((await app.request('/api/limited')).status).toBe(200);
    expect(query).not.toHaveBeenCalled();
  });
});

describe('the caller limit behind requireSession', () => {
  it('answers 429 to a session past 300 requests a minute, in production', async () => {
    env.NODE_ENV = 'production';
    const { rows } = fakeTable();
    vi.spyOn(auth.api, 'getSession').mockResolvedValue({
      user: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      session: { id: 'session-1' },
    } as Awaited<ReturnType<typeof auth.api.getSession>>);
    rows.set('api:caller:user:user-1', { count: 300, windowStart: Date.now() });
    const app = createApi().get('/things', requireSession, (c) => c.json([]));
    const response = await app.request('/api/things', {
      headers: { cookie: 'better-auth.session_token=signed-token' },
    });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('60');
  });

  it('answers 429 to an API key past 300 requests a minute, in production', async () => {
    env.NODE_ENV = 'production';
    const { rows } = fakeTable();
    vi.spyOn(auth.api, 'verifyApiKey').mockResolvedValue({
      valid: true,
      error: null,
      key: { id: 'key-1', referenceId: 'user-2' },
    } as Awaited<ReturnType<typeof auth.api.verifyApiKey>>);
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: 'user-2',
      name: 'n8n',
      email: 'n8n@example.com',
    } as never);
    rows.set('api:caller:key:key-1', { count: 300, windowStart: Date.now() });
    const app = createApi().get('/things', requireSession, (c) => c.json([]));
    const response = await app.request('/api/things', { headers: { 'x-api-key': 'ak_x' } });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('60');
  });
});

describe('the IP limit on /api/v1', () => {
  it('stops an IP before any credential is checked, with TRUSTED_IP_HEADER', async () => {
    env.NODE_ENV = 'production';
    env.TRUSTED_IP_HEADER = 'cf-connecting-ip';
    const { rows } = fakeTable();
    const getSession = vi.spyOn(auth.api, 'getSession');
    rows.set('api:ip:ip:203.0.113.7', { count: IP_LIMIT.max, windowStart: Date.now() });
    const response = await api.request('/api/v1/me', {
      headers: { 'cf-connecting-ip': '203.0.113.7', 'x-api-key': 'ak_made_up' },
    });
    expect(response.status).toBe(429);
    expect(getSession).not.toHaveBeenCalled();
  });
});
