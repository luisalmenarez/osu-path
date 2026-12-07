import type { Metadata } from 'next';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeSelect } from '@/features/settings/components/ThemeSelect';

export const metadata: Metadata = { title: 'Ajustes' };

export default function SettingsPage() {
  return (
    <div className='mx-auto flex max-w-4xl flex-col gap-6'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold tracking-tight'>Ajustes</h1>
        <p className='text-sm text-muted-foreground'>Preferencias de esta cuenta.</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Apariencia</h2>
          </CardTitle>
          <CardDescription>Se guarda en este navegador.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSelect />
        </CardContent>
      </Card>
    </div>
  );
}
