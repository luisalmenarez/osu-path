import { readdirSync } from 'node:fs';

import { createRoute } from '@hono/zod-openapi';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { api, createApi } from '@/api/app';
import { newRouter } from '@/api/router';
import { AppError, type ProblemDetails } from '@/lib/api-errors';

async function problemOf(response: Response): Promise<ProblemDetails> {
  expect(response.headers.get('content-type')).toBe('application/problem+json');
  return (await response.json()) as ProblemDetails;
}

/** The API's middleware and error handling, with routes that fail on purpose. */
function apiThatThrows(error: unknown) {
  return createApi().get('/boom', () => {
    throw error;
  });
}

const createThing = createRoute({
  method: 'post',
  path: '/things',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            name: z.string().min(2),
            age: z.number(),
            code: z.string().regex(/^[A-Z]{3}$/, 'Usa tres letras mayúsculas.'),
          }),
        },
      },
    },
  },
  responses: { 201: { description: 'Creado.' } },
});
const withValidation = createApi().route(
  '/',
  newRouter().openapi(createThing, (c) => c.json(c.req.valid('json'), 201)),
);

function postJson(body: string): RequestInit {
  return { method: 'POST', body, headers: { 'content-type': 'application/json' } };
}

describe('the API', () => {
  it('answers /api/health without touching any dependency, with a request id', async () => {
    const response = await api.request('/api/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('keeps a sane incoming request id and replaces anything else', async () => {
    const idOf = async (id: string) =>
      (await api.request('/api/health', { headers: { 'x-request-id': id } })).headers.get(
        'x-request-id',
      );
    expect(await idOf('req_1-a')).toBe('req_1-a');
    expect(await idOf('<script>')).toMatch(/^[0-9a-f-]{36}$/);
    expect(await idOf('x'.repeat(101))).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('serves Better Auth under /api/auth', async () => {
    const response = await api.request('/api/auth/ok');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("keeps the API key plugin's HTTP endpoints closed, even for a signed-in user", async () => {
    const paths = ['create', 'list', 'get', 'update', 'delete', 'some-future-endpoint'];
    for (const path of paths) {
      const response = await api.request(`/api/auth/api-key/${path}`, {
        method: 'POST',
        headers: {
          cookie: 'better-auth.session_token=signed-token',
          origin: 'http://localhost:3000',
        },
      });
      expect(response.status, path).toBe(404);
    }
  });

  it('answers an unknown path with a 404 in Problem Details', async () => {
    const response = await api.request('/api/nope', { headers: { 'x-request-id': 'req-404' } });
    expect(response.status).toBe(404);
    expect(await problemOf(response)).toMatchObject({
      status: 404,
      code: 'not_found',
      requestId: 'req-404',
    });
  });

  it('answers an AppError with its status and code', async () => {
    const response = await apiThatThrows(
      new AppError(404, 'not_found', 'El proyecto no existe.'),
    ).request('/api/boom', { headers: { 'x-request-id': 'req-1' } });
    expect(await problemOf(response)).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'El proyecto no existe.',
      code: 'not_found',
      requestId: 'req-1',
    });
    expect(response.headers.get('x-request-id')).toBe('req-1');
  });

  it('answers a unique violation from the database with a 409 that leaks nothing', async () => {
    const error = Object.assign(new Error('Unique constraint failed on email=ana@example.com'), {
      code: 'P2002',
    });
    const problem = await problemOf(await apiThatThrows(error).request('/api/boom'));
    expect(problem).toMatchObject({ status: 409, code: 'conflict' });
    expect(problem.detail).not.toContain('ana@example.com');
  });

  it('answers an unexpected error with a 500 that leaks nothing', async () => {
    const response = await apiThatThrows(
      new Error('connect ECONNREFUSED 10.0.0.5:5432 password=hunter2'),
    ).request('/api/boom');
    const problem = await problemOf(response);
    expect(problem).toMatchObject({ status: 500, code: 'internal_error' });
    expect(JSON.stringify(problem)).not.toMatch(/ECONNREFUSED|hunter2/);
    expect(problem.requestId).toBe(response.headers.get('x-request-id'));
  });

  it('answers invalid input with a 400 that names the field, in Spanish', async () => {
    const response = await withValidation.request(
      '/api/things',
      postJson('{"name":"a","age":"7","code":"abc"}'),
    );
    expect(response.status).toBe(400);
    const problem = await problemOf(response);
    expect(problem.code).toBe('validation_error');
    expect(problem.detail).toBe(
      'name: Demasiado pequeño: se esperaba que texto tuviera >=2 caracteres',
    );
    expect(problem.errors).toEqual({
      name: ['Demasiado pequeño: se esperaba que texto tuviera >=2 caracteres'],
      // The type it received, which the issue alone doesn't keep.
      age: ['Entrada inválida: se esperaba número, recibido texto'],
      // The schema's own message stays as written.
      code: ['Usa tres letras mayúsculas.'],
    });
  });

  it('passes valid input to the handler', async () => {
    const response = await withValidation.request(
      '/api/things',
      postJson('{"name":"Ana","age":7,"code":"ABC"}'),
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ name: 'Ana', age: 7, code: 'ABC' });
  });

  it('answers a body that is not JSON with a 400', async () => {
    const response = await withValidation.request('/api/things', postJson('{nope'));
    expect(await problemOf(response)).toMatchObject({ status: 400, code: 'bad_request' });
  });

  it('refuses a body over 1 MB with a 413', async () => {
    const response = await withValidation.request(
      '/api/things',
      postJson(JSON.stringify({ name: 'x'.repeat(1024 * 1024) })),
    );
    expect(await problemOf(response)).toMatchObject({ status: 413, code: 'content_too_large' });
  });
});

describe('src/app/api', () => {
  it('has a single Route Handler, the catch-all that hands requests to Hono', () => {
    const routeFiles = readdirSync('src/app/api', { recursive: true, encoding: 'utf8' })
      .filter((file) => /(^|\/)route\.(ts|tsx|js)$/.test(file))
      .sort();
    expect(routeFiles).toEqual(['[[...route]]/route.ts']);
  });
});
