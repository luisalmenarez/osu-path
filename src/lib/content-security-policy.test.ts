import { describe, expect, it } from 'vitest';

import { contentSecurityPolicy, newNonce, sentryOriginOf } from '@/lib/content-security-policy';

const BASE = { nonce: 'abc123', dev: false, https: true, sentryOrigin: null };

function directive(policy: string, name: string): string | undefined {
  return policy.split('; ').find((entry) => entry === name || entry.startsWith(`${name} `));
}

describe('contentSecurityPolicy', () => {
  it('runs only nonced scripts, without eval in production', () => {
    const policy = contentSecurityPolicy(BASE);
    expect(directive(policy, 'script-src')).toBe(
      "script-src 'self' 'nonce-abc123' 'strict-dynamic'",
    );
  });

  it('allows eval only for next dev', () => {
    const policy = contentSecurityPolicy({ ...BASE, dev: true });
    expect(directive(policy, 'script-src')).toContain("'unsafe-eval'");
  });

  it('lets nothing frame the app and keeps plugins and base tags out', () => {
    const policy = contentSecurityPolicy(BASE);
    expect(directive(policy, 'frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(directive(policy, 'object-src')).toBe("object-src 'none'");
    expect(directive(policy, 'base-uri')).toBe("base-uri 'none'");
  });

  it('upgrades insecure requests only over https', () => {
    expect(directive(contentSecurityPolicy(BASE), 'upgrade-insecure-requests')).toBeDefined();
    const overHttp = contentSecurityPolicy({ ...BASE, https: false });
    expect(directive(overHttp, 'upgrade-insecure-requests')).toBeUndefined();
  });

  it("opens connect-src to Sentry's origin only while Sentry is on", () => {
    const mirrors =
      'https://osu.direct https://storage.osu.direct https://api.nerinyan.moe https://dl.nerinyan.moe';
    expect(directive(contentSecurityPolicy(BASE), 'connect-src')).toBe(
      `connect-src 'self' ${mirrors}`,
    );
    const withSentry = contentSecurityPolicy({
      ...BASE,
      sentryOrigin: 'https://o1.ingest.sentry.io',
    });
    expect(directive(withSentry, 'connect-src')).toBe(
      `connect-src 'self' ${mirrors} https://o1.ingest.sentry.io`,
    );
  });
});

describe('newNonce', () => {
  it('gives 128 random bits in base64, new each time', () => {
    const nonce = newNonce();
    expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(newNonce()).not.toBe(nonce);
  });
});

describe('sentryOriginOf', () => {
  it("reads a DSN's origin and refuses anything else", () => {
    expect(sentryOriginOf('https://key@o1.ingest.sentry.io/42')).toBe(
      'https://o1.ingest.sentry.io',
    );
    expect(sentryOriginOf(undefined)).toBeNull();
    expect(sentryOriginOf('not a url')).toBeNull();
    expect(sentryOriginOf('javascript:alert(1)')).toBeNull();
  });
});
