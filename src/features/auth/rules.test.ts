import { describe, expect, it } from 'vitest';

import { ROUTES } from '@/config/routes';
import { loginPathFor, requiresSession, safeCallbackPath } from '@/features/auth/rules';

describe('requiresSession', () => {
  it('lets the public pages through', () => {
    expect(requiresSession('/login')).toBe(false);
    expect(requiresSession('/register')).toBe(false);
    expect(requiresSession('/')).toBe(false);
    expect(requiresSession('/u/AlmeisZ')).toBe(false);
  });

  it('protects every other page', () => {
    expect(requiresSession('/dashboard')).toBe(true);
    expect(requiresSession('/settings')).toBe(true);
  });

  it("doesn't treat a page that only starts like a public one as public", () => {
    expect(requiresSession('/login-admin')).toBe(true);
    expect(requiresSession('/login/extra')).toBe(false);
  });
});

describe('safeCallbackPath', () => {
  it('keeps a path of the app, with its query and hash', () => {
    expect(safeCallbackPath('/settings?tab=profile#theme')).toBe('/settings?tab=profile#theme');
  });

  it.each([
    ['another origin', 'https://evil.example/dashboard'],
    ['a protocol-relative URL', '//evil.example'],
    ['a backslash trick', '/\\evil.example'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a relative path', 'dashboard'],
    ['the login itself', '/login?callbackUrl=/login'],
    ['no value', undefined],
    ['a non-string', ['/dashboard']],
    ['an empty string', ''],
  ])('sends %s home', (_case, value) => {
    expect(safeCallbackPath(value)).toBe(ROUTES.home);
  });
});

describe('loginPathFor', () => {
  it('remembers where the person was going', () => {
    expect(loginPathFor('/settings?tab=1')).toBe('/login?callbackUrl=%2Fsettings%3Ftab%3D1');
  });

  it('adds no callback when it would only go home', () => {
    expect(loginPathFor('/dashboard')).toBe('/login');
    expect(loginPathFor('//evil.example')).toBe('/login');
  });
});
