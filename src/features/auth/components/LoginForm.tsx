'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signInSchema } from '@/features/auth/schema';
import { authClient } from '@/lib/auth-client';

interface LoginFormProps {
  /** Where to go once signed in, already checked by safeCallbackPath. */
  callbackPath: string;
}

const ERROR_ID = 'login-error';

/** The message for a failed sign-in, by the status Better Auth answered with. */
function messageFor(status: number): string {
  if (status === 429) return 'Demasiados intentos. Espera unos segundos y vuelve a intentarlo.';
  if (status === 401) return 'El correo o la contraseña no coinciden.';
  return 'No pudimos iniciar sesión. Revisa tu conexión y vuelve a intentarlo.';
}

/**
 * Posts to Better Auth's own endpoint (/api/auth/sign-in/email), not through a
 * Server Action: only requests through that endpoint pass its rate limit.
 */
export function LoginForm({ callbackPath }: LoginFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signInSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await authClient.signIn.email(parsed.data);
      if (result.error) {
        setError(messageFor(result.error.status));
        return;
      }
      router.replace(callbackPath);
      router.refresh();
    });
  }

  const describedBy = error ? ERROR_ID : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className='flex flex-col gap-4'>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='email'>Correo</Label>
        <Input
          id='email'
          name='email'
          type='email'
          autoComplete='email'
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='password'>Contraseña</Label>
        <Input
          id='password'
          name='password'
          type='password'
          autoComplete='current-password'
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
      </div>
      {error ? (
        <p id={ERROR_ID} role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : null}
      <Button type='submit' size='lg' disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
