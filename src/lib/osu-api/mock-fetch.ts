import fixture from './fixtures/almeisz.json';

/*
 * The osu! API answered from a real snapshot of AlmeisZ, with no network (OSU_API_MOCK, for E2E and
 * CI). Any other player doesn't exist, and a beatmap with mods outside the snapshot has no attributes.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const attributes: Record<string, unknown> = fixture.attributes;
const { user } = fixture;

export const mockFetch: typeof fetch = async (input, init) => {
  const path = decodeURIComponent(new URL(String(input)).pathname)
    .replace('/api/v2', '')
    .toLowerCase(); // usernames are case-insensitive, like in the API
  if (path === '/oauth/token') return json({ access_token: 'mock', expires_in: 86_400 });
  if ([`/users/@${user.username.toLowerCase()}/osu`, `/users/${user.id}/osu`].includes(path))
    return json(user);
  if (path === `/users/${user.id}/scores/best`) return json(fixture.scores);
  const beatmap = /^\/beatmaps\/(\d+)\/attributes$/.exec(path)?.[1];
  const { mods = [] } = init?.body ? (JSON.parse(String(init.body)) as { mods?: string[] }) : {};
  const found = beatmap && attributes[`${beatmap}:${mods.join(',')}`];
  return found ? json({ attributes: found }) : json({ error: null }, 404);
};
