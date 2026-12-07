import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

export const metadata: Metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return (
    <main className='mx-auto flex min-h-dvh max-w-4xl items-center p-4'>
      <EmptyState
        icon={SearchX}
        title='Esta página no existe'
        description='Puede que el enlace esté mal escrito o que la página se haya movido.'
        action={
          <Button asChild>
            <Link href={ROUTES.home}>Ir al inicio</Link>
          </Button>
        }
      />
    </main>
  );
}
