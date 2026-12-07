/*
 * `bun run osu:check <username or id>`: checks the osu! credentials (OSU_CLIENT_ID and
 * OSU_CLIENT_SECRET, from the .env Bun loads, never printed) with a profile and its top 5.
 */
import { createOsuClient } from '../src/features/osu-api/client';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const query = process.argv[2]?.trim();
const clientId = process.env['OSU_CLIENT_ID'];
const clientSecret = process.env['OSU_CLIENT_SECRET'];
if (!query) fail('Usage: bun run osu:check <username or id>');
if (!clientId || !clientSecret) fail('Set OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env first.');

const osu = createOsuClient({ clientId, clientSecret });
const user = await osu.getUser(/^\d+$/.test(query) ? { id: Number(query) } : { username: query });
if (!user) fail(`No osu! player named ${query}.`);

const rank = (value: number | null | undefined) => (value == null ? '—' : `#${value}`);
const { pp, global_rank, country_rank } = user.statistics;
console.log(`${user.username} (${user.country_code}) · ${pp.toFixed(2)}pp`);
console.log(`Global rank: ${rank(global_rank)} · Country rank: ${rank(country_rank)}\n\nTop 5:`);

const scores = await osu.getBestScores(user.id);
scores.slice(0, 5).forEach(({ beatmap, beatmapset, mods, pp }, index) => {
  const map = `${beatmapset.artist} - ${beatmapset.title} [${beatmap.version}]`;
  const modList = mods.map((mod) => mod.acronym).join('') || 'NM';
  const score = `${beatmap.difficulty_rating.toFixed(2)}★ · +${modList} · ${pp?.toFixed(0) ?? '—'}pp`;
  console.log(`${index + 1}. ${map} · ${score}`);
});
