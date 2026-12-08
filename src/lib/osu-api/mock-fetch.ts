import fixture from './fixtures/almeisz.json';
import nearby from './fixtures/almeisz-nearby.json';
import recent from './fixtures/almeisz-recent.json';
import rival from './fixtures/rival.json';

/*
 * The osu! API answered from a real snapshot of AlmeisZ, with no network (OSU_API_MOCK, for E2E and
 * CI): their profile and top (almeisz.json), and what the lists read around them, recorded with
 * the current rules by `bun run osu:snapshot` (almeisz-nearby.json): the page of the Colombian
 * ranking right above them, those players' tops, their most played maps and the attributes the
 * lists ask for. SCT_WyZN is the second player of the comparisons (rival.json, `--rival`), with
 * no most played maps. AlmeisZ's plays of a day are almeisz-recent.json (`--recent`); SCT_WyZN
 * has none. Any other player doesn't exist, and a beatmap with mods outside the
 * snapshot has no attributes.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const attributes: Record<string, unknown> = {
  ...fixture.attributes,
  ...nearby.attributes,
  ...rival.attributes,
};
const ranking: Record<string, unknown> = nearby.ranking;
const tops: Record<string, unknown> = {
  ...nearby.tops,
  [fixture.user.id]: fixture.scores,
  [rival.user.id]: rival.scores,
};
const users = [fixture.user, rival.user];

export const mockFetch: typeof fetch = async (input, init) => {
  const url = new URL(String(input));
  const query = (name: string) => Number(url.searchParams.get(name) ?? 0);
  const path = decodeURIComponent(url.pathname).replace('/api/v2', '').toLowerCase(); // usernames are case-insensitive, like in the API
  if (path === '/oauth/token') return json({ access_token: 'mock', expires_in: 86_400 });
  const user = users.find((u) =>
    [`/users/@${u.username.toLowerCase()}/osu`, `/users/${u.id}/osu`].includes(path),
  );
  if (user) return json(user);
  if (path === '/rankings/osu/performance')
    return json(ranking[query('cursor[page]')] ?? { cursor: null, ranking: [] });
  if (path === `/users/${fixture.user.id}/beatmapsets/most_played`)
    return json(nearby.mostPlayed.slice(query('offset'), query('offset') + query('limit')));
  if (path === `/users/${rival.user.id}/beatmapsets/most_played`) return json([]);
  if (path === `/users/${fixture.user.id}/scores/recent`) return json(recent.scores);
  if (path === `/users/${rival.user.id}/scores/recent`) return json([]);
  const top = /^\/users\/(\d+)\/scores\/best$/.exec(path)?.[1];
  if (top && tops[top]) return json(tops[top]);
  const beatmap = /^\/beatmaps\/(\d+)\/attributes$/.exec(path)?.[1];
  const { mods = [] } = init?.body ? (JSON.parse(String(init.body)) as { mods?: string[] }) : {};
  const found = beatmap && attributes[`${beatmap}:${mods.join(',')}`];
  return found ? json({ attributes: found }) : json({ error: null }, 404);
};
