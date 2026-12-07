import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApi } from '@/api/app';
import { requirePermission } from '@/api/middleware/permission';
import { requireSession } from '@/api/middleware/session';
import * as permissions from '@/config/permissions';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const APP_ORIGIN = 'http://localhost:3000';
const COOKIE = { cookie: 'better-auth.session_token=signed-token' };

function signedIn() {
  vi.spyOn(auth.api, 'getSession').mockResolvedValue({
    user: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
    session: { id: 'session-1' },
  } as Awaited<ReturnType<typeof auth.api.getSession>>);
}

const KEY = 'ak_' + 'k'.repeat(64);

/** A valid key whose owner is `owner`, or no owner when the user was deleted. */
function withKey(owner: { id: string; name: string; email: string } | null) {
  const verify = vi.spyOn(auth.api, 'verifyApiKey').mockResolvedValue({
    valid: true,
    error: null,
    key: { id: 'key-1', referenceId: 'user-2' },
  } as Awaited<ReturnType<typeof auth.api.verifyApiKey>>);
  const findOwner = vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(owner as never);
  return { verify, findOwner };
}

/** verifyApiKey's "invalid": for a bad key, or for any error, since it catches them all. */
function badKey(code = 'INVALID_API_KEY', { databaseUp = true } = {}) {
  vi.spyOn(auth.api, 'verifyApiKey').mockResolvedValue({
    valid: false,
    error: { message: 'Invalid API key.', code },
    key: null,
  } as Awaited<ReturnType<typeof auth.api.verifyApiKey>>);
  const probe = vi.spyOn(prisma, '$queryRaw');
  if (databaseUp) probe.mockResolvedValue([{ '?column?': 1 }] as never);
  else probe.mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5:5432'));
}

const app = createApi()
  .get('/things', requireSession, (c) =>
    c.json({ userId: c.var.user.id, credential: c.var.credential }),
  )
  .post('/things', requireSession, (c) => c.json({ saved: true }, 201))
  .delete('/things/1', requireSession, requirePermission('things:delete'), (c) =>
    c.body(null, 204),
  );

function post(headers: Record<string, string>): RequestInit {
  return { method: 'POST', body: 'name=x', headers: { ...COOKIE, ...headers } };
}

afterEach(() => vi.restoreAllMocks());

describe('requireSession', () => {
  it('answers 401 in Problem Details without a session', async () => {
    const response = await app.request('/api/things');
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ status: 401, code: 'unauthorized' });
  });

  it('leaves the user in c.var', async () => {
    signedIn();
    const response = await app.request('/api/things', { headers: COOKIE });
    expect(await response.json()).toEqual({
      userId: 'user-1',
      credential: { type: 'session', sessionId: 'session-1' },
    });
  });
});

describe('CSRF on writes that ride on the session cookie', () => {
  it('refuses a form post from another site', async () => {
    signedIn();
    const response = await app.request(
      '/api/things',
      post({
        'content-type': 'application/x-www-form-urlencoded',
        origin: 'https://evil.example',
        'sec-fetch-site': 'cross-site',
      }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ status: 403, code: 'forbidden' });
  });

  it('refuses a plain-text post with no origin at all', async () => {
    signedIn();
    const response = await app.request('/api/things', post({ 'content-type': 'text/plain' }));
    expect(response.status).toBe(403);
  });

  it("lets through a form post from the app's own origin", async () => {
    signedIn();
    const fromOrigin = await app.request(
      '/api/things',
      post({ 'content-type': 'application/x-www-form-urlencoded', origin: APP_ORIGIN }),
    );
    const fromSameSite = await app.request(
      '/api/things',
      post({ 'content-type': 'multipart/form-data', 'sec-fetch-site': 'same-origin' }),
    );
    expect(fromOrigin.status).toBe(201);
    expect(fromSameSite.status).toBe(201);
  });

  it('leaves JSON to CORS: a browser preflights it, and no origin is allowed by default', async () => {
    signedIn();
    const response = await app.request(
      '/api/things',
      post({ 'content-type': 'application/json', origin: 'https://evil.example' }),
    );
    expect(response.status).toBe(201);
  });
});

describe('requirePermission', () => {
  it("answers 403 when the user's role lacks the permission", async () => {
    signedIn();
    const response = await app.request('/api/things/1', {
      method: 'DELETE',
      headers: { ...COOKIE, origin: APP_ORIGIN },
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'forbidden' });
  });

  it('runs the handler when the role grants it', async () => {
    signedIn();
    const can = vi.spyOn(permissions, 'can').mockReturnValue(true);
    const response = await app.request('/api/things/1', {
      method: 'DELETE',
      headers: { ...COOKIE, origin: APP_ORIGIN },
    });
    expect(response.status).toBe(204);
    expect(can).toHaveBeenCalledWith('user', 'things:delete');
  });
});

describe('requireSession with an API key', () => {
  it("acts as the key's owner", async () => {
    const { verify, findOwner } = withKey({ id: 'user-2', name: 'n8n', email: 'n8n@example.com' });
    const response = await app.request('/api/things', { headers: { 'x-api-key': KEY } });
    expect(await response.json()).toEqual({
      userId: 'user-2',
      credential: { type: 'api-key', keyId: 'key-1' },
    });
    expect(verify).toHaveBeenCalledWith({ body: { key: KEY } });
    expect(findOwner).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'user-2' } }));
  });

  it('answers 401 for a key that is unknown, expired or revoked, without echoing it', async () => {
    badKey();
    const response = await app.request('/api/things', { headers: { 'x-api-key': KEY } });
    expect(response.status).toBe(401);
    const body = await response.text();
    expect(JSON.parse(body)).toMatchObject({ code: 'invalid_api_key' });
    expect(body).not.toContain(KEY);
  });

  it('answers 500, not 401, when the database is down: the key may be fine', async () => {
    badKey('INVALID_API_KEY', { databaseUp: false });
    const response = await app.request('/api/things', { headers: { 'x-api-key': KEY } });
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ code: 'internal_error' });
  });

  it('takes an empty header as no key, and goes on with the cookie', async () => {
    signedIn();
    const verify = vi.spyOn(auth.api, 'verifyApiKey');
    const response = await app.request('/api/things', {
      headers: { ...COOKIE, 'x-api-key': ' ' },
    });
    expect(response.status).toBe(200);
    expect(verify).not.toHaveBeenCalled();
  });

  it('answers 401 when the owner no longer exists', async () => {
    withKey(null);
    const response = await app.request('/api/things', { headers: { 'x-api-key': KEY } });
    expect(response.status).toBe(401);
  });

  it('looks only at the key when both come: a bad key is a 401 despite the cookie', async () => {
    signedIn();
    badKey();
    const response = await app.request('/api/things', {
      headers: { ...COOKIE, 'x-api-key': KEY },
    });
    expect(response.status).toBe(401);
  });

  it("needs no CSRF check: another site can't make a browser send the header", async () => {
    withKey({ id: 'user-2', name: 'n8n', email: 'n8n@example.com' });
    const response = await app.request('/api/things', {
      method: 'POST',
      body: 'name=x',
      headers: {
        'x-api-key': KEY,
        'content-type': 'text/plain',
        origin: 'https://evil.example',
      },
    });
    expect(response.status).toBe(201);
  });
});
