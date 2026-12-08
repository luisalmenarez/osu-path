/** Plays the total weighs: the top the API gives. */
const TOP_SIZE = 100;
const WEIGHT = 0.95;

/**
 * The weighted pp of a top: each play's pp times 0.95^position, best first, only the best 100.
 * Shared by the nearby page's simulator and the recent plays' "Worth replaying" (osu!path 019, 030).
 */
export function weightedPp(pps: readonly number[]): number {
  return [...pps]
    .sort((a, b) => b - a)
    .slice(0, TOP_SIZE)
    .reduce((sum, pp, index) => sum + pp * WEIGHT ** index, 0);
}
