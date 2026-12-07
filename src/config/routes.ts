/** The app's routes, named once: links, redirects and the proxy read them from here. */
export const ROUTES = {
  home: '/dashboard',
  settings: '/settings',
  login: '/login',
  register: '/register',
  search: '/',
  player: '/u',
} as const;

/** The pages anyone can open without a session. Everything else needs one. */
export const PUBLIC_PATHS: readonly string[] = [
  ROUTES.login,
  ROUTES.register,
  ROUTES.search,
  ROUTES.player,
];

/** A player's profile page. */
export const playerPath = (query: string) => `${ROUTES.player}/${encodeURIComponent(query)}`;

/** A player's card as a PNG, next to their page. */
export const playerCardPath = (query: string) => `${playerPath(query)}/carta.png`;
