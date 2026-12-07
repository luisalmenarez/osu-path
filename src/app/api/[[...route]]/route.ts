import { api } from '@/api/app';

/*
 * The whole API is one Hono app (src/api/app.ts): Next only hands it the
 * request. It runs on Node, Next's default runtime. There is no `runtime`
 * export on purpose: Cache Components rejects it, even set to 'nodejs'.
 */
function handle(request: Request): Promise<Response> {
  return Promise.resolve(api.fetch(request));
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
