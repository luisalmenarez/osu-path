import type { Messages } from '@/lib/i18n/dictionaries';
import type { GRADES } from '@/lib/osu-api/schema';

type Grade = (typeof GRADES)[number];

/** The letters and color of each grade: SS and S gold, silver with HD (XH, SH), A to D their own. */
const GRADE_LOOK: Record<Grade, { letters: string; color: string }> = {
  XH: { letters: 'SS', color: 'text-grade-silver border-grade-silver' },
  X: { letters: 'SS', color: 'text-grade-gold border-grade-gold' },
  SH: { letters: 'S', color: 'text-grade-silver border-grade-silver' },
  S: { letters: 'S', color: 'text-grade-gold border-grade-gold' },
  A: { letters: 'A', color: 'text-grade-a border-grade-a' },
  B: { letters: 'B', color: 'text-grade-b border-grade-b' },
  C: { letters: 'C', color: 'text-grade-c border-grade-c' },
  D: { letters: 'D', color: 'text-grade-d border-grade-d' },
  F: { letters: 'F', color: 'text-grade-d border-grade-d' },
};

/**
 * A play's grade, drawn by osu!path (not osu!'s icons): a slanted tag with its letters, in the
 * grade's token color, with its name for screen readers ("Rango SS plateado").
 */
export function GradeBadge({ grade, t }: { grade: Grade | null; t: Messages['t'] }) {
  if (!grade) return <span aria-hidden className='w-11' />;
  const { letters, color } = GRADE_LOOK[grade];
  return (
    <span
      role='img'
      aria-label={t.player.grade(t.player.grades[grade])}
      className={`grid h-7 w-11 -skew-x-12 place-items-center rounded-[8px] border-2 bg-muted ${color}`}
    >
      <span className='skew-x-12 font-heading text-[15px] leading-none font-bold'>{letters}</span>
    </span>
  );
}
