import { describe, expect, it } from 'vitest';

import { parseEnv } from '@/lib/env';

const VALID = {
  DATABASE_URL: 'postgresql://app:app@localhost:5432/app',
  BETTER_AUTH_SECRET: 'a-secret-of-at-least-thirty-two-characters',
  BETTER_AUTH_URL: 'http://localhost:3000',
  OSU_CLIENT_ID: '12345',
  OSU_CLIENT_SECRET: 'an-osu-client-secret',
};

describe('parseEnv', () => {
  it('fills the defaults', () => {
    expect(parseEnv(VALID)).toMatchObject({
      NODE_ENV: 'development',
      AUTH_SIGNUP_ENABLED: false,
      APP_TIMEZONE: 'America/Bogota',
    });
  });

  it('reads the sign-up flag and the time zone', () => {
    const env = parseEnv({ ...VALID, AUTH_SIGNUP_ENABLED: 'true', APP_TIMEZONE: 'Europe/Madrid' });
    expect(env.AUTH_SIGNUP_ENABLED).toBe(true);
    expect(env.APP_TIMEZONE).toBe('Europe/Madrid');
  });

  it('names every bad variable without printing its value', () => {
    const run = () =>
      parseEnv({ ...VALID, APP_TIMEZONE: 'Mars/Olympus', BETTER_AUTH_SECRET: 'short-secret' });
    expect(run).toThrow(/APP_TIMEZONE/);
    expect(run).toThrow(/BETTER_AUTH_SECRET/);
    expect(run).not.toThrow(/short-secret/);
  });

  it('requires the osu! credentials', () => {
    const run = () => parseEnv({ ...VALID, OSU_CLIENT_ID: 'abc', OSU_CLIENT_SECRET: '' });
    expect(run).toThrow(/OSU_CLIENT_ID[\s\S]*OSU_CLIENT_SECRET/);
  });

  it('refuses a database URL that is not Postgres', () => {
    expect(() => parseEnv({ ...VALID, DATABASE_URL: 'mysql://x@y/z' })).toThrow(/DATABASE_URL/);
  });

  it('reads CORS_ORIGINS as a list, empty by default', () => {
    expect(parseEnv(VALID).CORS_ORIGINS).toEqual([]);
    expect(parseEnv({ ...VALID, CORS_ORIGINS: '' }).CORS_ORIGINS).toEqual([]);
    expect(
      parseEnv({ ...VALID, CORS_ORIGINS: 'https://app.example.com, http://localhost:5173' })
        .CORS_ORIGINS,
    ).toEqual(['https://app.example.com', 'http://localhost:5173']);
  });

  it('refuses anything in CORS_ORIGINS that is not exactly an origin', () => {
    for (const bad of [
      '*',
      'https://app.example.com/',
      'https://app.example.com/path',
      'app.example.com',
      'ftp://x.example.com',
    ]) {
      expect(() => parseEnv({ ...VALID, CORS_ORIGINS: bad }), bad).toThrow(/CORS_ORIGINS/);
    }
  });

  it('reads TRUSTED_IP_HEADER as a lowercase header name, unset by default', () => {
    expect(parseEnv(VALID).TRUSTED_IP_HEADER).toBeUndefined();
    expect(parseEnv({ ...VALID, TRUSTED_IP_HEADER: '' }).TRUSTED_IP_HEADER).toBeUndefined();
    expect(parseEnv({ ...VALID, TRUSTED_IP_HEADER: 'CF-Connecting-IP' }).TRUSTED_IP_HEADER).toBe(
      'cf-connecting-ip',
    );
    expect(() => parseEnv({ ...VALID, TRUSTED_IP_HEADER: 'x forwarded: for' })).toThrow(
      /TRUSTED_IP_HEADER/,
    );
  });

  it('requires TRUSTED_IP_HEADER in production', () => {
    expect(() => parseEnv({ ...VALID, NODE_ENV: 'production' })).toThrow(/TRUSTED_IP_HEADER/);
    expect(
      parseEnv({ ...VALID, NODE_ENV: 'production', TRUSTED_IP_HEADER: 'x-forwarded-for' })
        .TRUSTED_IP_HEADER,
    ).toBe('x-forwarded-for');
  });

  it('takes a WEBHOOK_EXAMPLE_SECRET of 32 characters or more, or none', () => {
    expect(parseEnv(VALID).WEBHOOK_EXAMPLE_SECRET).toBeUndefined();
    expect(() => parseEnv({ ...VALID, WEBHOOK_EXAMPLE_SECRET: 'short' })).toThrow(
      /WEBHOOK_EXAMPLE_SECRET/,
    );
  });
});
