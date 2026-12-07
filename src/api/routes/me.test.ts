import { afterEach, describe, expect, it, vi } from 'vitest';

import { api } from '@/api/app';
import { auth } from '@/lib/auth';

afterEach(() => vi.restoreAllMocks());

describe('GET /api/v1/me', () => {
  it('answers 401 as Problem Details without a session', async () => {
    const response = await api.request('/api/v1/me');
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ status: 401, code: 'unauthorized' });
  });

  it('answers only the fields a client needs', async () => {
    vi.spyOn(auth.api, 'getSession').mockResolvedValue({
      user: {
        id: 'user-1',
        name: 'Ana',
        email: 'ana@example.com',
        emailVerified: false,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: { id: 'session-1', token: 'secret-token' },
    } as Awaited<ReturnType<typeof auth.api.getSession>>);
    const response = await api.request('/api/v1/me');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 'user-1', name: 'Ana', email: 'ana@example.com' });
  });
});
