import { describe, expect, it } from 'vitest';

import { api, createApi } from '@/api/app';
import { withDocs } from '@/api/openapi';

interface Document {
  openapi: string;
  paths: Record<string, Record<string, { security?: unknown; responses: Record<string, unknown> }>>;
  components: { schemas: Record<string, unknown>; securitySchemes: Record<string, unknown> };
}

async function document(): Promise<Document> {
  const response = await api.request('/api/openapi.json');
  expect(response.status).toBe(200);
  return (await response.json()) as Document;
}

describe('/api/openapi.json', () => {
  it('is an OpenAPI 3.1 document with every route, under /api', async () => {
    const doc = await document();
    expect(doc.openapi).toBe('3.1.0');
    expect(Object.keys(doc.paths).sort()).toEqual(['/api/health', '/api/v1/me']);
  });

  it('writes each route from the Zod schemas that validate it', async () => {
    const me = (await document()).paths['/api/v1/me']?.get;
    expect(me?.security).toEqual([{ session: [] }, { apiKey: [] }]);
    expect(me?.responses['200']).toMatchObject({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: { id: { type: 'string' }, name: { type: 'string' } },
            required: ['id', 'name', 'email'],
          },
        },
      },
    });
    expect(me?.responses['401']).toMatchObject({
      content: { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } },
    });
  });

  it('describes Problem Details and both credentials once, as components', async () => {
    const { components } = await document();
    expect(components.schemas.Problem).toMatchObject({
      required: ['type', 'title', 'status', 'detail', 'code', 'requestId'],
    });
    expect(components.securitySchemes.session).toMatchObject({ type: 'apiKey', in: 'cookie' });
    expect(components.securitySchemes.apiKey).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'x-api-key',
    });
  });
});

describe('/api/docs', () => {
  it("doesn't exist outside development", async () => {
    expect((await api.request('/api/docs')).status).toBe(404);
  });

  it('serves Swagger UI on the document when the UI is on', async () => {
    const response = await withDocs(createApi(), { ui: true }).request('/api/docs');
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('/api/openapi.json');
  });
});
