import { describe, expect, it, vi } from 'vitest';

import { createApi, withCron } from '@/api/app';

import { cronRoutes } from './cron';

// A placeholder of the length CRON_SECRET needs, plain so a secret scanner doesn't flag it.
const SECRET = 'x'.repeat(32);

function apiWithCron(ping: () => Promise<unknown>) {
  return createApi().route('/', cronRoutes(SECRET, ping));
}

describe('/api/cron/db-ping', () => {
  it('pings the database only with the cron secret', async () => {
    const ping = vi.fn(async () => [{ '?column?': 1 }]);
    const api = apiWithCron(ping);
    const call = (authorization?: string) =>
      api.request('/api/cron/db-ping', authorization ? { headers: { authorization } } : {});

    expect((await call()).status).toBe(401);
    expect((await call('Bearer not-the-secret')).status).toBe(401);
    expect(ping).not.toHaveBeenCalled();

    const ok = await call(`Bearer ${SECRET}`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ status: 'ok' });
    expect(ping).toHaveBeenCalledOnce();
  });

  it("answers a 500 that leaks nothing when the database doesn't answer", async () => {
    const api = apiWithCron(() => Promise.reject(new Error('connect ECONNREFUSED password=x')));
    const response = await api.request('/api/cron/db-ping', {
      headers: { authorization: `Bearer ${SECRET}` },
    });
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('password');
  });

  it("doesn't exist without its secret or without a database", () => {
    const route = vi.fn();
    withCron({ route }, undefined, true);
    withCron({ route }, SECRET, false);
    expect(route).not.toHaveBeenCalled();
    withCron({ route }, SECRET, true);
    expect(route).toHaveBeenCalledOnce();
  });
});
