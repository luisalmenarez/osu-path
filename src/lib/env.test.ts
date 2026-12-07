import { describe, expect, it } from 'vitest';

import { parseEnv } from '@/lib/env';

const VALID = {
  SITE_URL: 'http://localhost:3000',
  OSU_CLIENT_ID: '12345',
  OSU_CLIENT_SECRET: 'an-osu-client-secret',
};

describe('parseEnv', () => {
  it('fills the defaults, without a database', () => {
    expect(parseEnv(VALID)).toMatchObject({
      NODE_ENV: 'development',
      APP_TIMEZONE: 'America/Bogota',
      OSU_API_MOCK: false,
    });
    expect(parseEnv(VALID).DATABASE_URL).toBeUndefined();
    expect(parseEnv({ ...VALID, DATABASE_URL: '' }).DATABASE_URL).toBeUndefined();
  });

  it('reads the time zone', () => {
    expect(parseEnv({ ...VALID, APP_TIMEZONE: 'Europe/Madrid' }).APP_TIMEZONE).toBe(
      'Europe/Madrid',
    );
  });

  it('names every bad variable without printing its value', () => {
    const run = () =>
      parseEnv({ ...VALID, APP_TIMEZONE: 'Mars/Olympus', OSU_CLIENT_ID: 'secret-looking' });
    expect(run).toThrow(/APP_TIMEZONE/);
    expect(run).toThrow(/OSU_CLIENT_ID/);
    expect(run).not.toThrow(/secret-looking/);
  });

  it('requires the osu! credentials and the site URL', () => {
    const run = () => parseEnv({ ...VALID, OSU_CLIENT_ID: 'abc', OSU_CLIENT_SECRET: '' });
    expect(run).toThrow(/OSU_CLIENT_ID[\s\S]*OSU_CLIENT_SECRET/);
    expect(() => parseEnv({ ...VALID, SITE_URL: '' })).toThrow(/SITE_URL/);
  });

  it("takes Supabase's pooler URL from Vercel's integration when DATABASE_URL isn't set", () => {
    const pooler = 'postgres://user:pass@pooler.supabase.com:6543/postgres?pgbouncer=true';
    expect(parseEnv({ ...VALID, POSTGRES_PRISMA_URL: pooler }).DATABASE_URL).toBe(pooler);
    expect(
      parseEnv({ ...VALID, DATABASE_URL: 'postgresql://a@b/c', POSTGRES_PRISMA_URL: pooler })
        .DATABASE_URL,
    ).toBe('postgresql://a@b/c');
  });

  it('refuses a database URL that is not Postgres', () => {
    expect(() => parseEnv({ ...VALID, DATABASE_URL: 'mysql://x@y/z' })).toThrow(/DATABASE_URL/);
  });
});
