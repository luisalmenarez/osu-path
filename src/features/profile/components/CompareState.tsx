import { CloudOff, ListMusic, Users, UserX } from 'lucide-react';

import { StateTile } from '@/components/shared/StateTile';
import type { PlayerProfile } from '@/features/profile/profile-data';
import type { Messages } from '@/lib/i18n/dictionaries';

/**
 * Why there is no comparison: the first player of the two that has no profile (by the name in the
 * address), or the same player twice.
 */
export function CompareState({
  players,
  messages: { t },
}: {
  players: [{ name: string; result: PlayerProfile }, { name: string; result: PlayerProfile }];
  messages: Messages;
}) {
  const [first, second] = players;
  if (
    first.result.status === 'ok' &&
    second.result.status === 'ok' &&
    first.result.player.id === second.result.player.id
  ) {
    return (
      <StateTile icon={Users} title={t.compare.same.title}>
        {t.compare.same.text}
      </StateTile>
    );
  }
  const failed = players.find(({ result }) => result.status !== 'ok');
  if (!failed) return null;
  const { name, result } = failed;
  if (result.status === 'unavailable') {
    return (
      <StateTile icon={CloudOff} title={t.player.unavailable.title}>
        {t.player.unavailable.text}
      </StateTile>
    );
  }
  if (result.status === 'few-scores') {
    return (
      <StateTile icon={ListMusic} title={t.player.fewScores.title}>
        {t.player.fewScores.text(result.player.username)}
      </StateTile>
    );
  }
  return (
    <StateTile icon={UserX} title={t.compare.notFound(name)}>
      {t.player.notFound.text}
    </StateTile>
  );
}
