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
  // The site in English, and the Spanish prefix the proxy drops (docs/decisions.md, osu!path 014).
  '/en',
  '/es',
];

/** The site's own pages, in every language: the search and the players. */
export const isSitePath = (path: string) =>
  path === ROUTES.search || path === ROUTES.player || path.startsWith(`${ROUTES.player}/`);

/** A player's profile page. */
export const playerPath = (query: string) => `${ROUTES.player}/${encodeURIComponent(query)}`;

/** A player's card as a PNG, next to their page, in a language (?lang=en; Spanish by default). */
export const playerCardPath = (query: string, lang = 'es') =>
  `${playerPath(query)}/carta.png${lang === 'es' ? '' : `?lang=${lang}`}`;
