import { PUBLIC_PATHS, ROUTES } from '@/config/routes';

/*
 * Authentication rules, as pure functions: the proxy, the login page and the
 * user script read the same ones.
 */

/** The shortest password accepted, for sign-up and for `bun run user:create`. */
export const PASSWORD_MIN_LENGTH = 12;

/** Whether `pathname` needs a session. Every page does, except the public ones. */
export function requiresSession(pathname: string): boolean {
  return !PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Where to go after signing in. Only a path of this app counts: anything
 * else (another origin, `//evil.com`, `/\evil.com`, a public page that would
 * loop back to the login) goes home. This closes the open redirect a
 * `callbackUrl` from the query string would otherwise be.
 */
export function safeCallbackPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || /^\/[/\\]/.test(value)) {
    return ROUTES.home;
  }
  const base = 'http://app.invalid';
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return ROUTES.home;
  }
  if (url.origin !== base || !requiresSession(url.pathname)) return ROUTES.home;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The login page, remembering where the person was going. */
export function loginPathFor(pathWithSearch: string): string {
  const callback = safeCallbackPath(pathWithSearch);
  return callback === ROUTES.home
    ? ROUTES.login
    : `${ROUTES.login}?callbackUrl=${encodeURIComponent(callback)}`;
}
