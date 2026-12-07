/*
 * Where a player stands in their country and what their next goal takes (docs/decisions.md,
 * osu!path 019). Pure functions: the loader reads osu!, these decide.
 */

/** The round ranks the goal chips offer: the closest ones above the player. */
export const GOAL_MILESTONES = [1, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10_000];
/** The API's country ranking ends at page 200, of 50: no goal past it can be read. */
export const MAX_GOAL_RANK = 10_000;
/** Plays as good as the player's best that the realistic goal counts on. */
export const REALISTIC_PLAYS = 3;
/** Ranking pages the realistic goal may read to find its rank, each kept a day per country. */
export const REALISTIC_READS = 3;
/** A play the goal would need worth more than this many times the player's best isn't shown. */
export const OUT_OF_REACH = 2;
/** The most plays "plays like your best" counts before giving up. */
const MAX_LIKE_BEST = 100;
/** Plays the total weighs: the top the API gives. */
const TOP_SIZE = 100;
const WEIGHT = 0.95;

/**
 * The next round rank above `countryRank`, or null for the country's #1 or a player without rank:
 * the realistic goal's fallback when even its plays pass no one.
 */
export function defaultGoal(countryRank: number | null | undefined): number | null {
  if (!countryRank || countryRank <= 1) return null;
  return GOAL_MILESTONES.findLast((rank) => rank < countryRank) ?? null;
}

/** The milestones a player can pick: above them, at most `count`, the closest first. */
export const goalChoices = (countryRank: number, count = 4) =>
  GOAL_MILESTONES.filter((rank) => rank < countryRank)
    .reverse()
    .slice(0, count);

/** A goal the player asked for, if it is a rank above them that the API can read. */
export function validGoal(goal: number | undefined, countryRank: number): number | null {
  return goal !== undefined && goal >= 1 && goal < countryRank && goal <= MAX_GOAL_RANK
    ? goal
    : null;
}

/** The ranking page (from 1) and the index on it (from 0) of a country rank. */
export const goalSlot = (rank: number, pageSize = 50) => ({
  page: Math.ceil(rank / pageSize),
  index: (rank - 1) % pageSize,
});

/** The weighted pp of a top: each play's pp times 0.95^position, best first, only the best 100. */
export function weightedPp(pps: readonly number[]): number {
  return [...pps]
    .sort((a, b) => b - a)
    .slice(0, TOP_SIZE)
    .reduce((sum, pp, index) => sum + pp * WEIGHT ** index, 0);
}

/**
 * The total pp gained by adding `plays` to the top `pps`: the new weighted pp minus the old, as
 * osu! weighs it. The bonus pp (from the number of scores) is left as it is: a few plays barely
 * move it. Every play is assumed on a new map, never improving one already in the top.
 */
export const ppGain = (pps: readonly number[], plays: readonly number[]) =>
  weightedPp([...pps, ...plays]) - weightedPp(pps);

/**
 * The pp each of `count` equal plays has to be worth to add `gain` to the total, rounded up to a
 * whole pp; 0 when there is nothing to gain. The gain only grows with the play, so a binary search
 * finds it; a play worth `gain` plus the whole weighted top always does it.
 */
export function ppForGain(pps: readonly number[], gain: number, count = 1): number {
  if (gain <= 0) return 0;
  let low = 0;
  let high = gain + weightedPp(pps);
  while (high - low > 0.01) {
    const middle = (low + high) / 2;
    if (ppGain(pps, Array(count).fill(middle)) >= gain) high = middle;
    else low = middle;
  }
  return Math.ceil(high);
}

/** A country rank with its pp, from the ranking pages read (or the player's own). */
export type Anchor = { rank: number; pp: number };

/**
 * The country rank a player would reach with `pp`, from the ranks whose pp are known: right below
 * the last one they pass, interpolated between ranks that aren't consecutive. Past the best known
 * rank, `above` says it is that one or better. `anchors` hold the player's own rank last: they
 * can only climb.
 */
export function estimateRank(pp: number, anchors: readonly Anchor[]) {
  const sorted = [...anchors].sort((a, b) => a.rank - b.rank);
  const best = sorted[0];
  if (!best) return null;
  if (pp > best.pp) return { rank: best.rank, above: best.rank > 1 };
  for (let i = 1; i < sorted.length; i += 1) {
    const higher = sorted[i - 1]!;
    const lower = sorted[i]!;
    if (pp <= higher.pp && pp > lower.pp) {
      const share = (higher.pp - pp) / (higher.pp - lower.pp);
      return { rank: Math.ceil(higher.rank + (lower.rank - higher.rank) * share), above: false };
    }
  }
  return { rank: sorted.at(-1)!.rank, above: false };
}

/** The pp still missing to reach a goal's pp: 0 when the player is already past it. */
export const ppMissing = (playerPp: number, goalPp: number) =>
  Math.max(0, Math.ceil((goalPp - playerPp) * 100) / 100);

/** The player's total pp after REALISTIC_PLAYS more plays as good as their best. */
export function realisticTarget(pps: readonly number[], playerPp: number): number {
  const best = Math.max(0, ...pps);
  return playerPp + ppGain(pps, Array<number>(REALISTIC_PLAYS).fill(best));
}

/** The best known rank above the player whose pp `target` passes; null if it passes none. */
export function realisticRank(target: number, anchors: readonly Anchor[], countryRank: number) {
  const passed = anchors.filter((a) => a.rank < countryRank && a.pp < target).map((a) => a.rank);
  return passed.length > 0 ? Math.min(...passed) : null;
}

/**
 * The ranking page to read next to pin down the rank `target` reaches, or null once it is pinned:
 * the best rank it passes sits right below one it doesn't (or is #1), or the page to read is
 * already read. Between two known ranks it reads where the pp would fall, interpolated; above
 * every known rank it extrapolates with their slope. `anchors` include the player's own rank.
 */
export function nextRankingPage(
  target: number,
  anchors: readonly Anchor[],
  countryRank: number,
  read: ReadonlySet<number>,
): number | null {
  const lower = realisticRank(target, anchors, countryRank) ?? countryRank;
  if (lower === 1) return null;
  const notPassed = anchors.filter((a) => a.rank < lower && a.pp >= target).map((a) => a.rank);
  const ceiling = notPassed.length > 0 ? Math.max(...notPassed) : null;
  if (ceiling === lower - 1) return null;
  let guess: number;
  if (ceiling !== null) {
    guess = estimateRank(target, anchors)?.rank ?? lower;
  } else {
    const sorted = [...anchors].sort((a, b) => a.rank - b.rank);
    const [top, bottom] = [sorted[0]!, sorted.at(-1)!];
    const ranksPerPp = (bottom.rank - top.rank) / Math.max(0.01, top.pp - bottom.pp);
    guess = Math.max(1, Math.round(top.rank - (target - top.pp) * ranksPerPp));
  }
  const { page } = goalSlot(Math.min(guess, MAX_GOAL_RANK));
  return read.has(page) ? null : page;
}

/** Whether the play a goal needs is out of reach: worth more than OUT_OF_REACH times the best. */
export const outOfReach = (play: number, best: number) => play > OUT_OF_REACH * best;

/**
 * How many plays worth `play` add `gain` to the total; null if not even MAX_LIKE_BEST do (the
 * weights fade: past a point, more plays as good add next to nothing).
 */
export function playsLike(pps: readonly number[], gain: number, play: number): number | null {
  if (gain <= 0) return 0;
  for (let count = 1; count <= MAX_LIKE_BEST; count += 1) {
    if (ppGain(pps, Array<number>(count).fill(play)) >= gain) return count;
  }
  return null;
}

/** Whether a rank is one of the round ones (the chips), which read as "Top 500". */
export const isMilestone = (rank: number) => GOAL_MILESTONES.includes(rank);
