import { type Anchor, outOfReach, playsLike, ppForGain, ppMissing } from '@/features/ladder/rules';
import type { Messages } from '@/lib/i18n/dictionaries';

import { GoalPanel } from './GoalPanel';
import { type Neighbor, NeighborList } from './NeighborList';
import { PpSimulator } from './PpSimulator';

/** The goal, the simulator and the nearby players: the part of the page that reads the ranking. */
export function LadderView({
  self,
  countryRank,
  country,
  goal,
  choices,
  neighbors,
  pps,
  anchors,
  path,
  messages,
}: {
  /** The player, as a row of the list. */
  self: Neighbor;
  countryRank: number;
  country: string;
  goal: { rank: number; pp: number | null; kind: 'chosen' | 'realistic' | 'fallback' };
  choices: number[];
  neighbors: Neighbor[];
  /** The pp of the player's top, best first. */
  pps: number[];
  anchors: Anchor[];
  path: string;
  messages: Messages;
}) {
  const { t, f } = messages;
  const missing = goal.pp === null ? 0 : ppMissing(self.pp, goal.pp);
  const best = Math.max(0, ...pps);
  const onePlay = ppForGain(pps, missing);
  const threePlays = ppForGain(pps, missing, 3);
  // A play worth more than twice the best isn't a way there: plays like the best are, counted.
  const likeBest = playsLike(pps, missing, best);
  const countedWay = {
    label: t.ladder.likeBest(f.pp(best)),
    value: likeBest === null ? t.ladder.tooMany : t.ladder.about(f.integer(likeBest)),
  };
  const ways = [
    outOfReach(onePlay, best) ? countedWay : { label: t.ladder.onePlay, value: f.pp(onePlay) },
    outOfReach(threePlays, best)
      ? countedWay
      : { label: t.ladder.threePlays, value: `3 × ${f.pp(threePlays)}`, note: t.ladder.each },
  ].filter((way, index, all) => all.indexOf(way) === index);
  return (
    <>
      <GoalPanel
        goal={goal}
        missing={missing}
        share={goal.pp ? Math.min(1, self.pp / goal.pp) : 0}
        ways={ways}
        best={best}
        choices={choices}
        countryRank={countryRank}
        path={path}
        messages={messages}
      />
      <div className='min-[1001px]:sticky min-[1001px]:top-24 min-[1001px]:col-span-5 min-[1001px]:self-start'>
        <PpSimulator
          pps={pps}
          playerPp={self.pp}
          countryRank={countryRank}
          anchors={anchors}
          best={best}
          forGoal={missing > 0 && !outOfReach(onePlay, best) ? onePlay : null}
          locale={messages.locale}
        />
      </div>
      <NeighborList neighbors={neighbors} player={self} country={country} messages={messages} />
    </>
  );
}
