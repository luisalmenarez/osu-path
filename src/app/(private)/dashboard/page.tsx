import { LayoutDashboard } from 'lucide-react';
import type { Metadata } from 'next';

import { EmptyState } from '@/components/shared/EmptyState';
import { getDashboardData } from '@/features/dashboard/dashboard-data';

export const metadata: Metadata = { title: 'Inicio' };

export default async function DashboardPage() {
  const { firstName } = await getDashboardData();

  return (
    <div className='mx-auto flex max-w-4xl flex-col gap-6'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold tracking-tight'>Hola, {firstName}</h1>
        <p className='text-sm text-muted-foreground'>Este es el inicio de tu proyecto.</p>
      </header>
      <EmptyState
        icon={LayoutDashboard}
        title='Todavía no hay nada aquí'
        description='El primer feature del proyecto se muestra en esta página.'
      />
    </div>
  );
}
