import pino from 'pino';
import { describe, expect, it } from 'vitest';

import { LOGGER_OPTIONS } from '@/lib/logger';

function logged(object: object): string {
  let line = '';
  const log = pino(
    { ...LOGGER_OPTIONS, level: 'info' },
    { write: (chunk: string) => (line += chunk) },
  );
  log.info(object, 'request');
  return line;
}

describe('logger', () => {
  it('never writes an API key, wherever it sits', () => {
    const key = 'ak_secret-key-value';
    const line = logged({
      'x-api-key': key,
      headers: { 'x-api-key': key },
      req: { headers: { 'x-api-key': key } },
      apiKey: key,
    });
    expect(line).not.toContain(key);
    expect(line).toContain('[redacted]');
  });

  it('never writes credentials or personal data', () => {
    const line = logged({
      password: 'hunter2-password',
      headers: { authorization: 'Bearer tok_1', cookie: 'better-auth.session_token=s1' },
      user: { email: 'ana@example.com' },
    });
    expect(line).not.toMatch(/hunter2|tok_1|session_token|ana@example/);
  });
});
