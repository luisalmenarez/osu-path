import type { Messages } from '@/lib/i18n/dictionaries';
import type { GRADES } from '@/lib/osu-api/schema';

type Grade = (typeof GRADES)[number];

/** The letters and color of each grade: SS and S gold, silver with HD (XH, SH), A to D their own. */
const GRADE_LOOK: Record<Grade, { letters: string; color: string }> = {
  XH: { letters: 'SS', color: 'bg-grade-silver' },
  X: { letters: 'SS', color: 'bg-grade-gold' },
  SH: { letters: 'S', color: 'bg-grade-silver' },
  S: { letters: 'S', color: 'bg-grade-gold' },
  A: { letters: 'A', color: 'bg-grade-a' },
  B: { letters: 'B', color: 'bg-grade-b' },
  C: { letters: 'C', color: 'bg-grade-c' },
  D: { letters: 'D', color: 'bg-grade-d' },
  F: { letters: 'F', color: 'bg-grade-d' },
};

/**
 * A play's grade, drawn by osu!path (not osu!'s icons): a slanted tag filled with the grade's
 * token color and its letters in grade-ink, with its name for screen readers ("Rango SS plateado").
 */
export function GradeBadge({ grade, t }: { grade: Grade | null; t: Messages['t'] }) {
  if (!grade) return <span aria-hidden className='w-11' />;
  const { letters, color } = GRADE_LOOK[grade];
  return (
    <span
      role='img'
      aria-label={t.player.grade(t.player.grades[grade])}
      className={`grid h-7 w-11 -skew-x-12 place-items-center rounded-[8px] text-grade-ink ${color}`}
    >
      <span className='skew-x-12 font-heading text-[15px] leading-none font-bold'>{letters}</span>
    </span>
  );
}
