'use client';

import { BookmarkPlus } from 'lucide-react';

import { StateTile } from '@/components/shared/StateTile';
import { PracticeList } from '@/features/practice/components/PracticeList';
import { useLocalPractice } from '@/features/practice/local-practice';
import type { PracticePlay } from '@/features/practice/rules';
import type { PracticeMap } from '@/features/practice/schema';
import { DownloadAll } from '@/features/recommendations/components/DownloadAll';
import { usePageLocale } from '@/hooks/use-page-locale';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * The practice list with "Descargar todos", composed here from the two features (osu!path 033):
 * the maps come from the database (`stored`) or, without one, from this browser.
 */
export function PracticeSection({
  player,
  stored,
  plays,
  topAccuracy,
  editable,
}: {
  player: { id: number; username: string };
  stored: PracticeMap[] | null;
  plays: PracticePlay[];
  topAccuracy: number;
  editable: boolean;
}) {
  const { t } = getDictionary(usePageLocale());
  const local = useLocalPractice(stored ? null : player.id);
  const maps = stored ?? local;
  if (maps.length === 0) {
    const empty = editable ? t.practice.empty : t.practice.emptyOther;
    return (
      <StateTile icon={BookmarkPlus} title={empty.title}>
        {editable ? t.practice.empty.text : t.practice.emptyOther.text(player.username)}
      </StateTile>
    );
  }
  return (
    <div className='flex flex-col gap-4'>
      {stored ? null : <p className='m-0 text-sm text-muted-foreground'>{t.practice.local}</p>}
      <DownloadAll maps={[...maps]} list={t.practice.downloadName} />
      <p className='m-0 text-sm text-muted-foreground sm:hidden'>{t.download.phone}</p>
      <PracticeList
        label={t.practice.list(player.username)}
        maps={maps}
        plays={plays}
        topAccuracy={topAccuracy}
        editable={editable}
        ownerId={player.id}
        mode={stored ? 'db' : 'local'}
      />
    </div>
  );
}
