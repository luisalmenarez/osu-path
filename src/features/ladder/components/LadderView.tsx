import { type Anchor, ppForGain, ppMissing } from '@/features/ladder/rules';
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
  goal: { rank: number; pp: number | null };
  choices: number[];
  neighbors: Neighbor[];
  /** The pp of the player's top, best first. */
  pps: number[];
  anchors: Anchor[];
  path: string;
  messages: Messages;
}) {
  const missing = goal.pp === null ? 0 : ppMissing(self.pp, goal.pp);
  const onePlay = ppForGain(pps, missing);
  return (
    <>
      <GoalPanel
        goal={goal}
        missing={missing}
        share={goal.pp ? Math.min(1, self.pp / goal.pp) : 0}
        onePlay={onePlay}
        threePlays={ppForGain(pps, missing, 3)}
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
          best={pps[0] ?? 0}
          forGoal={missing > 0 ? onePlay : null}
          locale={messages.locale}
        />
      </div>
      <NeighborList neighbors={neighbors} player={self} country={country} messages={messages} />
    </>
  );
}
