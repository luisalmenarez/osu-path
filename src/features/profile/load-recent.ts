import type { OsuApi } from '@/lib/osu-api/api';

import { sessionSummary, toRecentPlay, worthReplaying } from './recent';

/**
 * A player's last 24 hours by username or ID: their plays (failed ones too), the session's
 * summary and "Para repetir". Three calls cold (user, top and recent plays), never the profile's
 * attributes (osu!path 030).
 */
export async function loadRecent(api: OsuApi, query: string) {
  const user = await api.getUser(/^\d+$/.test(query) ? { id: Number(query) } : { username: query });
  if (!user) return { status: 'not-found' as const };
  const [scores, top] = await Promise.all([
    api.getRecentScores(user.id),
    api.getBestScores(user.id),
  ]);
  const plays = scores.map((score) => toRecentPlay(score, top));
  // osu!'s accuracy of the player: their top's, weighted like the pp.
  const topAccuracy = user.statistics.hit_accuracy / 100;
  return {
    status: 'ok' as const,
    player: { id: user.id, username: user.username, avatarUrl: user.avatar_url },
    plays,
    summary: sessionSummary(plays),
    replay: worthReplaying(scores, top, topAccuracy),
    // When it was read: the rows say how long ago each play was from here.
    readAt: Date.now(),
  };
}
