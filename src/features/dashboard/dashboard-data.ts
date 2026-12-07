import 'server-only';

import { requireSession } from '@/lib/session';

/** What the home page shows: only the fields it renders, never the record. */
export interface DashboardData {
  firstName: string;
}

/**
 * The home page's loader. Every loader checks the session itself, even under
 * a layout that already did: a page can be rendered without its layout
 * (a client navigation, a refetch).
 */
export async function getDashboardData(): Promise<DashboardData> {
  const { user } = await requireSession();
  return { firstName: user.name.split(' ')[0] ?? user.name };
}
