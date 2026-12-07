/*
 * Where a player stands in their country and what their next goal takes (docs/decisions.md,
 * osu!path 018). Pure functions: the loader reads osu!, these decide.
 */

/** The round ranks a goal defaults to: the next one above the player. */
export const GOAL_MILESTONES = [1, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10_000];
/** The API's country ranking ends at page 200, of 50: no goal past it can be read. */
export const MAX_GOAL_RANK = 10_000;
/** Plays the total weighs: the top the API gives. */
const TOP_SIZE = 100;
const WEIGHT = 0.95;

/** The next round rank above `countryRank`, or null for the country's #1 or a player without rank. */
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
