import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { isSignUpOpen } from '@/features/auth/auth-data';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { safeCallbackPath } from '@/features/auth/rules';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { callbackUrl } = await searchParams;
  const callbackPath = safeCallbackPath(Array.isArray(callbackUrl) ? callbackUrl[0] : callbackUrl);
  if (await getSession()) redirect(callbackPath);

  return (
    <main className='flex min-h-dvh items-center justify-center bg-muted p-4'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>
            <h1 className='text-xl font-semibold'>Iniciar sesión</h1>
          </CardTitle>
          <CardDescription>Entra con tu correo y tu contraseña.</CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-4'>
          <LoginForm callbackPath={callbackPath} />
          {isSignUpOpen() ? (
            <p className='text-center text-sm text-muted-foreground'>
              ¿No tienes cuenta?{' '}
              <Link
                href={ROUTES.register}
                className='font-medium text-foreground underline-offset-4 hover:underline'
              >
                Crea una
              </Link>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
