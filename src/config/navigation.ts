import { House, type LucideIcon, Settings } from 'lucide-react';

import { ROUTES } from '@/config/routes';

export interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** The sidebar's links, in order. A new section of the app adds its entry here. */
export const NAVIGATION: readonly NavigationItem[] = [
  { label: 'Inicio', href: ROUTES.home, icon: House },
  { label: 'Ajustes', href: ROUTES.settings, icon: Settings },
];
