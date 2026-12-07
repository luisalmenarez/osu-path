/*
 * Map recommendations from the tops of the players right above in the country ranking
 * (docs/decisions.md, osu!path 006 and 007). Pure functions: the loaders fetch, these decide.
 */
import {
  decimal,
  duration,
  formatBpm,
  formatPp,
  formatStars,
  integer,
  sharePercents,
  sharesText,
} from '@/lib/format';
import type { OsuScore } from '@/lib/osu-api/client';

/** Players right above the player in their country ranking whose tops are read, one call each. */
export const NEARBY_PLAYERS = 15;
/** Players per page of the API's country ranking. */
export const RANKING_PAGE_SIZE = 50;
/** Candidates that get attributes with their mods (one API call each), and how they're shared. */
export const ATTRIBUTE_CANDIDATES = 41;
const SLOTS = { style: 14, polish: 12 }; // "Robar pp" gets the rest
/** "Para pulir": stars with mods this far below the bottom of the comfort range. */
const POLISH_BELOW = { most: 0.8, least: 0.2 };
/** "Para pulir" aims for at least this many maps, loosening its margin when it falls short. */
export const POLISH_MIN = 8;
/**
 * How "Para pulir" loosens: a step at a time, down to `most` below the maps of the range (aim or
 * speed share) or below the player's median length (stamina, in seconds).
 */
export const POLISH_LOOSEN = {
  share: { step: 0.01, most: 0.06 },
  stamina: { step: 5, most: 30 },
};
export const LIST_SIZE = 20;
/** How far above the ceiling (top 10 stars with mods) "Robar pp" reaches. */
const STEAL_REACH = 0.3;
/** Slack of the star estimate made before asking for attributes. */
const ESTIMATE_SLACK = 0.25;
/**
 * Star multipliers, only to shortlist before the real attributes: the median ratio of stars with
 * mods to base stars of the measured candidates, by mods (osu!path 013). HD counts: it raises the
 * stars too. A combination without its own is the product of its mods'.
 */
const STAR_FACTOR: Record<string, number> = {
  DT: 1.403, // 83 maps, 80 % between 1.38 and 1.44
  HD: 1.066, // 63 maps, 1.04–1.09
  DTHD: 1.461, // 135 maps, 1.43–1.49
  HDHR: 1.119, // 7 maps
  HR: 1.05,
  HT: 0.75,
  EZ: 0.8,
};
/** The stars a candidate would have with its mods, before measuring them. */
export function estimateStars(baseStars: number, mods: string[]): number {
  const key = mods.filter((mod) => mod !== 'NC').join('');
  const factor =
    STAR_FACTOR[key] ?? mods.reduce((product, mod) => product * (STAR_FACTOR[mod] ?? 1), 1);
  return baseStars * factor;
}
/** How far outside the comfort ranges "Para tu estilo" still accepts a map. */
const TOLERANCE = { stars: 0.25, bpm: 0.05, shorter: 0.75, longer: 1.5 };
/** Mods that don't change difficulty or pp enough to split a map in two candidates. */
const IGNORED_MODS = ['CL', 'SD', 'PF', 'NF', 'TD'];

export type Range = { low: number; high: number };
export type StyleKind = 'dt' | 'nomod' | 'mixed';
export type Skill = 'aim' | 'speed' | 'stamina';
/** What the lists need from the player's profile. */
export type PlayerContext = {
  style: StyleKind;
  /** Weighted share of the top with DT/NC, and without speed mods. */
  styleShares: { dt: number; noSpeed: number };
  comfort: { stars: Range | null; bpm: Range | null; length: Range | null };
  medianLength: number | null;
  aimShare: number | null;
  /** The maps' median aim share in the player's range of stars: what "more aim" is measured by. */
  aimReference: number;
  skill: Skill;
  ceilingStars: number | null;
  ppToBeat: number;
};
export type Candidate = ReturnType<typeof collectCandidates>[number];
export type RatedCandidate = Candidate & { stars: number; aim: number; speed: number };
export type Recommendation = ReturnType<typeof styleList>[number];

/**
 * The one ranking page to read: the one holding the player right above, if it holds `count`
 * players above `countryRank`; otherwise the page before, whose last `count` are a few ranks
 * further up (fewer than `count`). One call instead of two.
 */
export function nearbyRankingPage(countryRank: number, count = NEARBY_PLAYERS): number {
  const page = Math.max(1, Math.ceil((countryRank - 1) / RANKING_PAGE_SIZE));
  const above = countryRank - 1 - (page - 1) * RANKING_PAGE_SIZE;
  return above >= count || page === 1 ? page : page - 1;
}

/** From that page (its user IDs in ranking order), the `count` closest above `countryRank`. */
export function nearbyPlayerIds(
  page: number,
  userIds: number[],
  countryRank: number,
  count = NEARBY_PLAYERS,
): number[] {
  return userIds
    .map((id, index) => ({ id, rank: (page - 1) * RANKING_PAGE_SIZE + index + 1 }))
    .filter(({ rank }) => rank < countryRank)
    .slice(-count)
    .map(({ id }) => id);
}

/** The pp a new play has to beat to enter the top: the #50 play, or the last one in a short top. */
export function ppToBeat(scores: OsuScore[]): number {
  return scores[Math.min(49, scores.length - 1)]?.pp ?? 0;
}

/** NC counts as DT, and mods that don't change difficulty are dropped. */
export function canonicalMods(mods: string[]): string[] {
  const kept = mods
    .map((mod) => (mod === 'NC' ? 'DT' : mod))
    .filter((mod) => !IGNORED_MODS.includes(mod));
  return [...new Set(kept)].sort();
}

// Like the profile (osu!path 002): only DT speeds up; HT isn't adjusted yet.
const rate = (mods: string[]) => (mods.includes('DT') ? 1.5 : 1);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

/**
 * Every beatmap with mods in the nearby tops, except sets the player already played: how many tops
 * have it and its reference pp (the median of theirs).
 */
export function collectCandidates(tops: OsuScore[][], playedSets: Set<number>) {
  const byKey = new Map<string, { score: OsuScore; mods: string[]; pps: number[] }>();
  for (const score of tops.flat()) {
    if (playedSets.has(score.beatmapset.id) || score.pp === null) continue;
    const mods = canonicalMods(score.mods.map((mod) => mod.acronym));
    const key = `${score.beatmap.id}:${mods.join('')}`;
    const entry = byKey.get(key) ?? { score, mods, pps: [] };
    entry.pps.push(score.pp);
    byKey.set(key, entry);
  }
  return [...byKey].map(([key, { score, mods, pps }]) => ({
    key,
    beatmapId: score.beatmap.id,
    setId: score.beatmapset.id,
    artist: score.beatmapset.artist,
    title: score.beatmapset.title,
    version: score.beatmap.version,
    mods,
    baseStars: score.beatmap.difficulty_rating,
    bpm: score.beatmap.bpm * rate(mods),
    length: score.beatmap.total_length / rate(mods),
    holders: pps.length,
    refPp: median(pps),
  }));
}

/** A DT player gets DT maps; a nomod player, maps without DT or HT; a mixed one, any. */
export function fitsStyle(mods: string[], style: StyleKind): boolean {
  if (style === 'dt') return mods.includes('DT');
  if (style === 'nomod') return !mods.includes('DT') && !mods.includes('HT');
  return true;
}

const byHoldersThenPp = (a: Candidate, b: Candidate) => b.holders - a.holders || b.refPp - a.refPp;

const within = (value: number, range: Range | null) =>
  range !== null && value >= range.low && value <= range.high;

/** The comfort ranges with their tolerance: where "Para tu estilo" looks. */
function zoneOf({ stars, bpm, length }: PlayerContext['comfort']) {
  const widen = (range: Range | null, low: (v: number) => number, high: (v: number) => number) =>
    range && { low: low(range.low), high: high(range.high) };
  return {
    stars: widen(
      stars,
      (v) => v - TOLERANCE.stars,
      (v) => v + TOLERANCE.stars,
    ),
    bpm: widen(
      bpm,
      (v) => v * (1 - TOLERANCE.bpm),
      (v) => v * (1 + TOLERANCE.bpm),
    ),
    length: widen(
      length,
      (v) => v * TOLERANCE.shorter,
      (v) => v * TOLERANCE.longer,
    ),
  };
}

/** The first of each set: the one that fits best, when the list is already in order. */
export function onePerSet<T extends { setId: number }>(maps: T[]): T[] {
  const seen = new Set<number>();
  return maps.filter((map) => !seen.has(map.setId) && Boolean(seen.add(map.setId)));
}

/** How much of the player's top is in the map's mod family: DT/NC, HT, or no speed mod. */
function familyShare(mods: string[], { dt, noSpeed }: PlayerContext['styleShares']) {
  if (mods.includes('DT')) return dt;
  if (mods.includes('HT')) return Math.max(0, 1 - dt - noSpeed);
  return noSpeed;
}

/** "Robar pp" order: nearby tops × reference pp, times how much the player plays that mod family. */
const stealScore = (c: Candidate, player: PlayerContext) =>
  c.holders * c.refPp * familyShare(c.mods, player.styleShares);

/**
 * How much more of the skill to polish the map asks than the maps of the player's range do
 * (osu!path 012): its share of the difficulty above their median. Stamina: its length above the
 * player's median.
 */
function demand(m: RatedCandidate, player: PlayerContext): number {
  if (player.skill === 'stamina') return m.length - (player.medianLength ?? Infinity);
  const aim = m.aim + m.speed > 0 ? m.aim / (m.aim + m.speed) : 0.5;
  return player.skill === 'aim' ? aim - player.aimReference : player.aimReference - aim;
}

/**
 * The candidates worth their attributes, one per set in each part, by base stars times a rough mod
 * factor (with slack): up to SLOTS.style of the player's style whose BPM and length already fit,
 * up to SLOTS.polish below the comfort range, closest to its middle (longer than the median, for
 * stamina), and the rest
 * for "Robar pp", by its score.
 */
export function shortlist(candidates: Candidate[], player: PlayerContext): Candidate[] {
  const comfortLow = player.comfort.stars?.low ?? 0;
  const comfortHigh = player.comfort.stars?.high ?? Infinity;
  const estimate = (c: Candidate) => estimateStars(c.baseStars, c.mods);
  const inStars = (c: Candidate, low: number, high: number) =>
    estimate(c) >= low - ESTIMATE_SLACK && estimate(c) <= high + ESTIMATE_SLACK;
  const zone = zoneOf(player.comfort);
  const taken = new Set<Candidate>();
  const take = (from: Candidate[], count: number, test: (c: Candidate) => boolean) => {
    const picked = onePerSet(from.filter((c) => !taken.has(c) && test(c))).slice(0, count);
    picked.forEach((c) => taken.add(c));
    return picked;
  };
  const byHolders = [...candidates].sort(byHoldersThenPp);
  const style = take(
    byHolders,
    SLOTS.style,
    (c) =>
      fitsStyle(c.mods, player.style) &&
      inStars(c, comfortLow - TOLERANCE.stars, comfortHigh + TOLERANCE.stars) &&
      within(c.bpm, zone.bpm) &&
      within(c.length, zone.length),
  );
  // Closest to the middle of its window first: the most held maps sit near the player's level.
  const polishMiddle = comfortLow - (POLISH_BELOW.most + POLISH_BELOW.least) / 2;
  const byPolishFit = [...byHolders].sort(
    (a, b) => Math.abs(estimate(a) - polishMiddle) - Math.abs(estimate(b) - polishMiddle),
  );
  const polish = take(
    byPolishFit,
    SLOTS.polish,
    (c) =>
      inStars(c, comfortLow - POLISH_BELOW.most, comfortLow - POLISH_BELOW.least) &&
      (player.skill !== 'stamina' || c.length > (player.medianLength ?? Infinity)),
  );
  const reach = (player.ceilingStars ?? 0) + STEAL_REACH;
  const byScore = [...candidates].sort((a, b) => stealScore(b, player) - stealScore(a, player));
  const steal = take(
    byScore,
    ATTRIBUTE_CANDIDATES - style.length - polish.length,
    (c) => c.refPp > player.ppToBeat && inStars(c, 0, reach),
  );
  return [...style, ...polish, ...steal];
}

/** 0 at the middle of the range, 1 at its edges. */
const offCenter = (value: number, range: Range | null) =>
  range
    ? Math.abs(value - (range.low + range.high) / 2) / Math.max((range.high - range.low) / 2, 1e-9)
    : 0;
const holdersText = (n: number) =>
  `${n} jugador${n === 1 ? '' : 'es'} cercano${n === 1 ? '' : 's'}`;

/**
 * "Para tu estilo": of the player's style and, with its mods, inside the three comfort ranges (with
 * their tolerance); the closest to the middle of the ranges first, stars counting double.
 */
export function styleList(rated: RatedCandidate[], player: PlayerContext) {
  const { stars, bpm, length } = player.comfort;
  const zone = zoneOf(player.comfort);
  const fit = (m: RatedCandidate) =>
    2 * offCenter(m.stars, stars) + offCenter(m.bpm, bpm) + offCenter(m.length, length);
  const maps = rated
    .filter((m) => fitsStyle(m.mods, player.style))
    .filter((m) => within(m.stars, zone.stars) && within(m.bpm, zone.bpm))
    .filter((m) => within(m.length, zone.length))
    .sort((a, b) => fit(a) - fit(b));
  return onePerSet(maps)
    .slice(0, LIST_SIZE)
    .map((m) => ({
      ...m,
      reason: `En tu zona: ${formatStars(m.stars)} a ${formatBpm(m.bpm)} en ${duration(m.length)}, y lo tienen ${holdersText(m.holders)}.`,
    }));
}

/**
 * "Para pulir": any mods, 0.8★ to 0.2★ below the comfort range, that ask more of the skill to
 * polish than the maps of the player's range; the ones that ask the most first.
 */
export function polishList(rated: RatedCandidate[], player: PlayerContext) {
  const low = player.comfort.stars?.low ?? 0;
  const byDemand = onePerSet(
    rated
      .filter((m) => m.stars >= low - POLISH_BELOW.most && m.stars <= low - POLISH_BELOW.least)
      .sort((a, b) => demand(b, player) - demand(a, player)),
  );
  // More than the maps of the range first; short of POLISH_MIN, a step less each time.
  const { step, most } = player.skill === 'stamina' ? POLISH_LOOSEN.stamina : POLISH_LOOSEN.share;
  let floor = 0;
  let maps = byDemand.filter((m) => demand(m, player) > floor);
  while (maps.length < POLISH_MIN && floor - step >= -most - 1e-9) {
    floor -= step;
    maps = byDemand.filter((m) => demand(m, player) > floor);
  }
  const median = duration(player.medianLength ?? 0);
  const why = (m: RatedCandidate) => {
    const more = demand(m, player) > 0;
    if (player.skill === 'stamina') {
      return `Dura ${duration(m.length)}, ${more ? 'más que' : 'cerca de'} tu mediana de ${median}`;
    }
    const [share, range] = sharePercents(
      skillShare(m, player.skill),
      referenceShare(player, player.skill),
    );
    return more
      ? `El ${share} de su dificultad es ${player.skill}, más que en los mapas de tu rango`
      : `El ${share} de su dificultad es ${player.skill}, cerca del ${range} de los mapas de tu rango`;
  };
  return maps.slice(0, LIST_SIZE).map((m) => ({
    ...m,
    reason: `${why(m)}, a ${formatStars(m.stars)}: un poco por debajo de tu zona.`,
  }));
}

/**
 * "Robar pp": reference pp above the play to beat, up to the ceiling + 0.3★. Ordered by nearby
 * tops × reference pp, weighted by how much the player plays the map's mod family: nothing is
 * left out, a family they rarely play only goes down.
 */
export function stealList(rated: RatedCandidate[], player: PlayerContext) {
  const reach = (player.ceilingStars ?? 0) + STEAL_REACH;
  const maps = rated
    .filter((m) => m.refPp > player.ppToBeat && m.stars <= reach)
    .sort((a, b) => stealScore(b, player) - stealScore(a, player));
  return onePerSet(maps)
    .slice(0, LIST_SIZE)
    .map((m) => ({
      ...m,
      reason: `Lo tienen ${holdersText(m.holders)} con ~${formatPp(m.refPp)}; tu play #50 da ${formatPp(player.ppToBeat)}.`,
    }));
}

export type ListName = 'estilo' | 'pulir' | 'robar';

/** The command that downloads a list, with the username quoted for the shell when it needs it. */
export function downloadCommand(username: string, list: ListName): string {
  const user = /^[\w.-]+$/.test(username) ? username : `'${username.replaceAll("'", `'\\''`)}'`;
  return `bun run maps:download --user ${user} --list ${list}`;
}

const SKILL_NAMES: Record<Skill, string> = { aim: 'aim', speed: 'speed', stamina: 'stamina' };
const STYLE_NAMES: Record<StyleKind, string> = {
  dt: 'DT',
  nomod: 'sin mods de velocidad',
  mixed: 'con cualquier mod',
};
const skillShare = (m: { aim: number; speed: number }, skill: 'aim' | 'speed') =>
  m.aim + m.speed > 0 ? (skill === 'aim' ? m.aim : m.speed) / (m.aim + m.speed) : 0.5;
/** The skill's share of the difficulty in the maps of the player's range. */
const referenceShare = (player: PlayerContext, skill: 'aim' | 'speed') =>
  skill === 'aim' ? player.aimReference : 1 - player.aimReference;

/** The chip of a "Para pulir" map: how much of the skill to polish it asks ("Speed 41 %"). */
export function polishChip(
  m: { aim: number; speed: number; length: number },
  player: PlayerContext,
) {
  if (player.skill === 'stamina') return `Dura ${duration(m.length)}`;
  const [share] = sharePercents(skillShare(m, player.skill), referenceShare(player, player.skill));
  return `${player.skill === 'aim' ? 'Aim' : 'Speed'} ${share}`;
}

const plain = new Intl.NumberFormat('es-CO');
const starsRange = (low: number, high: number) =>
  `${decimal.format(low)}–${formatStars(high)} con mods`;

/** The sentence above each list: what it holds, from the same rules that made it. */
export function listSentence(
  list: ListName,
  maps: { aim: number; speed: number; length: number }[],
  player: PlayerContext & { nearby: number },
): string {
  const { stars, bpm, length } = player.comfort;
  if (list === 'estilo') {
    const zone =
      stars && bpm && length
        ? `: ${starsRange(stars.low, stars.high)}, BPM ${integer.format(bpm.low)}–${integer.format(bpm.high)} y ${duration(length.low)}–${duration(length.high)}, con un poco de margen`
        : '';
    return `Mapas nuevos ${STYLE_NAMES[player.style]} dentro de tu rango cómodo${zone}. El pp es la mediana de los jugadores cercanos que lo tienen.`;
  }
  if (list === 'pulir') {
    const low = stars?.low ?? 0;
    const below = `Un poco por debajo de tu zona (${starsRange(low - POLISH_BELOW.most, low - POLISH_BELOW.least)})`;
    // Loosened to reach POLISH_MIN, some maps only come close: then it says how far they go.
    if (player.skill === 'stamina') {
      const median = player.medianLength ?? 0;
      const lengths = maps.map((m) => m.length);
      if (lengths.some((length) => length <= median)) {
        return `${below} y de duración cercana o mayor que la mediana de tu top (${duration(median)}): van de ${duration(Math.min(...lengths))} a ${duration(Math.max(...lengths))}, para sostener tu nivel más tiempo.`;
      }
      return `${below} y más largos que la mediana de tu top (${duration(median)}), para sostener tu nivel más tiempo.`;
    }
    const skill = player.skill;
    const range = referenceShare(player, skill);
    const shares = maps.map((m) => skillShare(m, skill));
    if (maps.length === 0) {
      return `${below} y con más ${SKILL_NAMES[skill]} que los mapas de tu rango, donde es el ${sharePercents(range, range)[0]} de la dificultad.`;
    }
    const least = Math.min(...shares);
    const most = Math.max(...shares);
    if (least <= range) {
      const [from, to, theirs] = sharesText([least, most, range]);
      return `${below}, los que más ${SKILL_NAMES[skill]} piden: ahí los mapas de tu rango tienen el ${theirs} de la dificultad, y estos van del ${from} al ${to}.`;
    }
    const [top, theirs] = sharePercents(most, range);
    return `${below} y con más ${SKILL_NAMES[skill]} que los mapas de tu rango: ahí es el ${theirs} de la dificultad, y estos mapas llegan al ${top}.`;
  }
  return `Del top de los ${player.nearby} jugadores justo encima de ti en tu país. Dan más que tu play #50 (${formatPp(player.ppToBeat)}) y llegan hasta tu techo + ${formatStars(STEAL_REACH, plain)}; primero los de los mods que más juegas.`;
}
