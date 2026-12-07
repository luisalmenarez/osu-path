import { describe, expect, it } from 'vitest';

import { api, createApi } from '@/api/app';
import { withDocs } from '@/api/openapi';

interface Document {
  openapi: string;
  paths: Record<string, Record<string, { security?: unknown; responses: Record<string, unknown> }>>;
  components: { schemas: Record<string, unknown> };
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
    expect(Object.keys(doc.paths).sort()).toEqual(['/api/health']);
  });

  it('writes each route from the Zod schemas that validate it', async () => {
    const health = (await document()).paths['/api/health']?.get;
    expect(health?.responses['200']).toMatchObject({
      content: {
        'application/json': {
          schema: { type: 'object', properties: { status: { type: 'string', enum: ['ok'] } } },
        },
      },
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
