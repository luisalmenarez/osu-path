import type { CSSProperties, ReactNode } from 'react';

import { bestDay, change, type Day, placesOf, risingStreak } from '@/features/progress/rules';
import type { Messages } from '@/lib/i18n/dictionaries';

const eyebrow =
  'm-0 font-sans text-xs font-extrabold tracking-[.08em] text-muted-foreground uppercase';
const big = 'font-heading text-[30px] leading-none font-bold';
const note = 'text-sm font-bold text-muted-foreground';
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

function Tile({ title, delay, children }: { title: string; delay: number; children: ReactNode }) {
  return (
    <div className='tile flex animate-rise flex-col gap-2 px-[22px] py-[18px]' style={rise(delay)}>
      <h2 className={eyebrow}>{title}</h2>
      {children}
    </div>
  );
}

/** The pp and the places a window gained, or why there is nothing to say yet. */
function Gain({
  days,
  history,
  today,
  country,
  messages: { t, f },
}: {
  days: number;
  history: readonly Day[];
  today: string;
  country: string;
  messages: Messages;
}) {
  const gained = change(history, days, today);
  const places = placesOf(gained);
  if (gained.pp === null && !places) return <p className={`m-0 ${note}`}>{t.progress.noChange}</p>;
  const placesText =
    places && t.progress.places(places.places, places.scope === 'global', country, f);
  // Without two days of pp (a seeded history), the places lead.
  if (gained.pp === null) {
    return (
      <>
        <div className='font-heading text-[22px] leading-tight font-bold text-highlight'>
          {placesText}
        </div>
        <div className={note}>{t.progress.noPp}</div>
      </>
    );
  }
  return (
    <>
      <div className={`${big} text-primary`}>{f.ppChange(gained.pp)}</div>
      {placesText ? <div className={note}>{placesText}</div> : null}
    </>
  );
}

/** Last 7 and 30 days, the best day and the rising streak, over the whole history. */
export function ProgressStats({
  history,
  today,
  country,
  messages,
}: {
  history: readonly Day[];
  today: string;
  country: string;
  messages: Messages;
}) {
  const { t, f } = messages;
  const best = bestDay(history);
  const streak = risingStreak(history, today);
  return (
    <section
      aria-label={t.progress.stats}
      className='grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[1001px]:grid-cols-4'
    >
      <Tile title={t.progress.week} delay={0}>
        <Gain days={7} history={history} today={today} country={country} messages={messages} />
      </Tile>
      <Tile title={t.progress.month} delay={0.06}>
        <Gain days={30} history={history} today={today} country={country} messages={messages} />
      </Tile>
      <Tile title={t.progress.bestDay} delay={0.12}>
        {best ? (
          <>
            <div className={`${big} text-primary`}>{f.ppChange(best.pp)}</div>
            <div className={note}>{f.day(best.day)}</div>
          </>
        ) : (
          <p className={`m-0 ${note}`}>{t.progress.bestDayNone}</p>
        )}
      </Tile>
      <Tile title={t.progress.streak} delay={0.18}>
        <div className={`${big} ${streak > 0 ? 'text-highlight' : 'text-foreground'}`}>
          {t.progress.streakDays(streak)}
        </div>
        <div className={note}>{t.progress.streakNote}</div>
      </Tile>
    </section>
  );
}
