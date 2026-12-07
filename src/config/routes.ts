/** The app's routes, named once: links, redirects and the proxy read them from here. */
export const ROUTES = {
  search: '/',
  player: '/u',
  maps: '/mapas',
} as const;

const under = (path: string, route: string) => path === route || path.startsWith(`${route}/`);

/** The site's own pages, in every language: the search, the players and the maps. */
export const isSitePath = (path: string) =>
  path === ROUTES.search || under(path, ROUTES.player) || under(path, ROUTES.maps);

/** A player's profile page. */
export const playerPath = (query: string) => `${ROUTES.player}/${encodeURIComponent(query)}`;

/** A player's card as a PNG, next to their page, in a language (?lang=en; Spanish by default). */
export const playerCardPath = (query: string, lang = 'es') =>
  `${playerPath(query)}/carta.png${lang === 'es' ? '' : `?lang=${lang}`}`;

/** A beatmap set's page in the catalog, opened on one difficulty and its mods ("" without). */
export const mapPath = (setId: number, beatmap?: { id: number; mods: string }) =>
  `${ROUTES.maps}/${setId}${beatmap ? `?b=${beatmap.id}&m=${beatmap.mods || 'NM'}` : ''}`;

/** The player last searched for, so /mapas can offer their level (src/proxy.ts sets it). */
export const PLAYER_COOKIE = 'osu-path-player';
