import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { isSignUpOpen } from '@/features/auth/auth-data';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Crear cuenta' };

/** Exists only while sign-up is open (AUTH_SIGNUP_ENABLED); a 404 otherwise. */
export default async function RegisterPage() {
  if (!isSignUpOpen()) notFound();
  if (await getSession()) redirect(ROUTES.home);

  return (
    <main className='flex min-h-dvh items-center justify-center bg-muted p-4'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>
            <h1 className='text-xl font-semibold'>Crear cuenta</h1>
          </CardTitle>
          <CardDescription>Con tu nombre, tu correo y una contraseña.</CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-4'>
          <RegisterForm />
          <p className='text-center text-sm text-muted-foreground'>
            ¿Ya tienes cuenta?{' '}
            <Link
              href={ROUTES.login}
              className='font-medium text-foreground underline-offset-4 hover:underline'
            >
              Inicia sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
