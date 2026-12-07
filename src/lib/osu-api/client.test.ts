import { describe, expect, it, vi } from 'vitest';

import { createOsuClient, OSU_API_VERSION } from './client';

const STATS = { pp: 3132.5, global_rank: 150_000, country_rank: 970, hit_accuracy: 97.7 };
const USER = { id: 2, username: 'player', country_code: 'CO', avatar_url: 'a', statistics: STATS };
const MAP = { id: 10, version: 'Insane', difficulty_rating: 5.1, bpm: 180, total_length: 90 };
const SET = { id: 20, artist: 'Artist', title: 'Title' };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

/** The token endpoint gives a token lasting a day; each API call takes the next response. */
function setup(responses: Response[], now = () => 0) {
  const isToken = (url: RequestInfo | URL) => String(url).endsWith('/oauth/token');
  const fetch = vi.fn(async (url: RequestInfo | URL, _init?: RequestInit) =>
    isToken(url) ? json({ access_token: 'tk', expires_in: 86_400 }) : responses.shift()!,
  );
  const sleep = vi.fn(async (_ms: number) => {});
  const client = createOsuClient({ clientId: '1', clientSecret: 'secret', fetch, sleep, now });
  const calls = (token: boolean) => fetch.mock.calls.filter(([url]) => isToken(url) === token);
  return { client, sleep, apiCalls: () => calls(false), tokenCalls: () => calls(true) };
}

describe('token', () => {
  it('uses client credentials with the public scope and keeps the token until it expires', async () => {
    let time = 0;
    const { client, tokenCalls } = setup([json(USER), json(USER), json(USER)], () => time);
    await client.getUser({ id: 2 });
    time = 86_000_000; // 400 s left: reused
    await client.getUser({ id: 2 });
    const body = new URLSearchParams(String(tokenCalls()[0]![1]!.body));
    expect([body.get('grant_type'), body.get('scope')]).toEqual(['client_credentials', 'public']);
    expect(tokenCalls()).toHaveLength(1);
    time = 86_350_000; // in its last minute: renewed
    await client.getUser({ id: 2 });
    expect(tokenCalls()).toHaveLength(2);
  });
  it('shares one token request between concurrent calls', async () => {
    const { client, tokenCalls } = setup([json(USER), json(USER)]);
    await Promise.all([client.getUser({ id: 2 }), client.getUser({ id: 2 })]);
    expect(tokenCalls()).toHaveLength(1);
  });
  it('fails without the secret in the message', async () => {
    const fetch = vi.fn(async () => json({}, 401));
    const client = createOsuClient({ clientId: '1', clientSecret: 'secret', fetch });
    await expect(client.getUser({ id: 2 })).rejects.toThrow(
      'osu! API answered 401 for /oauth/token',
    );
  });
});

describe('parsing', () => {
  it('sends the token and API version, and keeps only the fields it uses', async () => {
    const { client, apiCalls } = setup([json({ ...USER, statistics: { ...STATS, ranked: 1 } })]);
    expect(await client.getUser({ username: 'player' })).toEqual(USER);
    const [url, init] = apiCalls()[0]!;
    expect(url).toBe('https://osu.ppy.sh/api/v2/users/@player/osu');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer tk',
      'x-api-version': OSU_API_VERSION,
    });
  });
  it('returns null for a missing user and rejects a response without a used field', async () => {
    const { client } = setup([json({}, 404), json({ ...USER, statistics: {} })]);
    expect(await client.getUser({ username: 'nobody' })).toBeNull();
    await expect(client.getUser({ id: 2 })).rejects.toThrow(/pp/);
  });
  it('parses the best scores with their mods and beatmap', async () => {
    const score = { id: 1, pp: 250.4, accuracy: 0.97, mods: [{ acronym: 'DT' }], ended_at: 'x' };
    const { client } = setup([json([{ ...score, beatmap: MAP, beatmapset: SET }])]);
    expect(await client.getBestScores(2)).toEqual([{ ...score, beatmap: MAP, beatmapset: SET }]);
  });
  it('posts the mods to the attributes endpoint', async () => {
    const attributes = { star_rating: 6.2, aim_difficulty: 3.1, speed_difficulty: 2.9 };
    const { client, apiCalls } = setup([json({ attributes: { ...attributes, max_combo: 900 } })]);
    expect(await client.getBeatmapAttributes(10, ['DT'])).toEqual(attributes);
    expect(JSON.parse(String(apiCalls()[0]![1]?.body))).toEqual({ mods: ['DT'], ruleset: 'osu' });
  });
});

describe('pagination', () => {
  it('pages the most played beatmaps 100 at a time', async () => {
    const played = { beatmap_id: 10, count: 42, beatmapset: { id: 20 } };
    const { client, apiCalls } = setup([json([{ ...played, beatmap: MAP }])]);
    expect(await client.getMostPlayed(2, 2)).toEqual([played]);
    expect(apiCalls()[0]![0]).toContain('/users/2/beatmapsets/most_played?limit=100&offset=200');
  });
  it('pages the country ranking by cursor until there is no next page', async () => {
    const entry = {
      pp: 4264,
      global_rank: 60_000,
      user: { id: 3, username: 'b', country_code: 'CO' },
    };
    const { client, apiCalls } = setup([
      json({ cursor: { page: 2 }, ranking: [entry] }),
      json({ cursor: null, ranking: [] }),
    ]);
    expect(await client.getCountryRanking('CO')).toEqual({ players: [entry], nextPage: 2 });
    expect(await client.getCountryRanking('CO', 2)).toEqual({ players: [], nextPage: null });
    const queries = apiCalls().map(([url]) => decodeURIComponent(String(url)).split('?')[1]);
    expect(queries).toEqual(['country=CO&cursor[page]=1', 'country=CO&cursor[page]=2']);
  });
});

describe('retry on 429', () => {
  it('waits Retry-After, or a doubling backoff, and tries again', async () => {
    const { client, sleep } = setup([
      json({}, 429, { 'retry-after': '3' }),
      json({}, 429),
      json(USER),
    ]);
    expect(await client.getUser({ id: 2 })).toEqual(USER);
    expect(sleep.mock.calls).toEqual([[3000], [2000]]);
  });
  it('gives up after three retries', async () => {
    const { client, apiCalls } = setup([429, 429, 429, 429].map((status) => json({}, status)));
    await expect(client.getUser({ id: 2 })).rejects.toMatchObject({ status: 429 });
    expect(apiCalls()).toHaveLength(4);
  });
});

describe('pace', () => {
  it('holds the 61st call of a minute until the first one leaves the window', async () => {
    let time = 0;
    const waits: number[] = [];
    const fetch = vi.fn(async (url: RequestInfo | URL) =>
      String(url).endsWith('/oauth/token')
        ? json({ access_token: 'tk', expires_in: 86_400 })
        : json(USER),
    );
    const client = createOsuClient({
      clientId: '1',
      clientSecret: 'secret',
      fetch,
      now: () => time,
      sleep: async (ms) => {
        waits.push(ms);
        time += ms;
      },
    });
    // The token is the first of the 60; then 59 users go, and the 60th user waits a minute.
    for (let i = 0; i < 60; i += 1) await client.getUser({ id: 2 });
    expect(waits).toEqual([60_000]);
    expect(fetch).toHaveBeenCalledTimes(61);
  });

  it('keeps no pace for the snapshot, which never reaches osu!', async () => {
    const sleep = vi.fn(async (_ms: number) => {});
    const fetch = vi.fn(async (url: RequestInfo | URL) =>
      String(url).endsWith('/oauth/token')
        ? json({ access_token: 'tk', expires_in: 86_400 })
        : json(USER),
    );
    const client = createOsuClient({
      clientId: '1',
      clientSecret: 'secret',
      fetch,
      sleep,
      rateLimit: null,
    });
    for (let i = 0; i < 70; i += 1) await client.getUser({ id: 2 });
    expect(sleep).not.toHaveBeenCalled();
  });
});
