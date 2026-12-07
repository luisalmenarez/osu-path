import { z } from 'zod';

/*
 * Imported first by src/instrumentation-client.ts, before any schema runs in
 * the browser (src/lib/env-public.ts parses one as it loads).
 *
 * Zod checks whether it may compile its parsers with `new Function` the first
 * time an object schema parses. The Content-Security-Policy forbids eval, so
 * that probe would be reported as a violation on every load, even though Zod
 * catches it. Without JIT it never probes, and parses the same way, a little
 * slower. Only the browser: the server has no policy and keeps the JIT.
 */
z.config({ jitless: true });
