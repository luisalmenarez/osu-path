/** The app's routes, named once: links, redirects and the proxy read them from here. */
export const ROUTES = {
  home: '/dashboard',
  settings: '/settings',
  login: '/login',
  register: '/register',
} as const;

/** The pages anyone can open without a session. Everything else needs one. */
export const PUBLIC_PATHS: readonly string[] = [ROUTES.login, ROUTES.register];
