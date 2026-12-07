import { describe, expect, it } from 'vitest';

import { connectionOptions, SUPABASE_ROOT_CA } from './database-url';

describe('connectionOptions', () => {
  it("verifies Supabase's connections against its root CA, without the URL's sslmode", () => {
    const options = connectionOptions(
      'postgres://user:pass@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true',
    );
    expect(options.ssl).toEqual({ ca: SUPABASE_ROOT_CA });
    expect(options.connectionString).not.toContain('sslmode');
    expect(options.connectionString).toContain('pgbouncer=true');
    expect(connectionOptions('postgres://u:p@db.abc.supabase.co:5432/postgres').ssl).toBeDefined();
    expect(SUPABASE_ROOT_CA).toMatch(
      /^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/,
    );
  });

  it('leaves any other database as it is', () => {
    const local = 'postgresql://app:app@localhost:5434/app';
    expect(connectionOptions(local)).toEqual({ connectionString: local });
  });
});
