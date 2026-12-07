/** The app's routes, named once: links, redirects and the proxy read them from here. */
export const ROUTES = {
  search: '/',
  player: '/u',
} as const;

/** The site's own pages, in every language: the search and the players. */
export const isSitePath = (path: string) =>
  path === ROUTES.search || path === ROUTES.player || path.startsWith(`${ROUTES.player}/`);

/** A player's profile page. */
export const playerPath = (query: string) => `${ROUTES.player}/${encodeURIComponent(query)}`;

/** A player's card as a PNG, next to their page, in a language (?lang=en; Spanish by default). */
export const playerCardPath = (query: string, lang = 'es') =>
  `${playerPath(query)}/carta.png${lang === 'es' ? '' : `?lang=${lang}`}`;

/** A player's nearby players and goal, next to their page (the segment is the same in every language). */
export const playerNearbyPath = (query: string) => `${playerPath(query)}/cercanos`;
