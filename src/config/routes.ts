/** The app's routes, named once: links, redirects and the proxy read them from here. */
export const ROUTES = {
  search: '/',
  player: '/u',
  compare: '/comparar',
  maps: '/mapas',
} as const;

/**
 * The site's own pages, in every language: the search, the players, the comparisons and the maps,
 * and the site's Open Graph image (/opengraph-image-…/site), which the home page links in /es/….
 */
export const isSitePath = (path: string) =>
  path === ROUTES.search ||
  path.startsWith('/opengraph-image') ||
  [ROUTES.player, ROUTES.compare, ROUTES.maps].some(
    (route) => path === route || path.startsWith(`${route}/`),
  );

/** A player's profile page. */
export const playerPath = (query: string) => `${ROUTES.player}/${encodeURIComponent(query)}`;

/** A player's card as a PNG, next to their page, in a language (?lang=en; Spanish by default). */
export const playerCardPath = (query: string, lang = 'es') =>
  `${playerPath(query)}/carta.png${lang === 'es' ? '' : `?lang=${lang}`}`;

/** Two players side by side: the second's maps are the ones the first hasn't played. */
export const comparePath = (first: string, second: string) =>
  `${ROUTES.compare}/${encodeURIComponent(first)}/${encodeURIComponent(second)}`;

/** A player's nearby players and goal, next to their page (the segment is the same in every language). */
export const playerNearbyPath = (query: string) => `${playerPath(query)}/cercanos`;

/** A player's plays of the last 24 hours and "Para repetir" (osu!path 030). */
export const playerRecentPath = (query: string) => `${playerPath(query)}/recientes`;

/** A player's daily progress, next to their page (the same segment in every language). */
export const playerProgressPath = (query: string) => `${playerPath(query)}/progreso`;
/** A player's practice list (osu!path 033). */
export const playerPracticePath = (query: string) => `${playerPath(query)}/practica`;

/** A beatmap set's page in the catalog, opened on one difficulty and its mods ("" without). */
export const mapPath = (setId: number, beatmap?: { id: number; mods: string }) =>
  `${ROUTES.maps}/${setId}${beatmap ? `?b=${beatmap.id}&m=${beatmap.mods || 'NM'}` : ''}`;

/** The player last searched for, so /mapas can offer their level without a "mi perfil" (src/proxy.ts sets it). */
export const PLAYER_COOKIE = 'osu-path-player';

/** "Mi perfil": the player this browser said it is, "id:name" (src/features/me). */
export const ME_COOKIE = 'osu-path-me';

/** A player's comparison form, with the player already in as the first. */
export const compareFromPath = (first: string) =>
  `${ROUTES.compare}?a=${encodeURIComponent(first)}`;
