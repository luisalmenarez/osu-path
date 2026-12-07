'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/config/routes';
import { PASSWORD_MIN_LENGTH } from '@/features/auth/rules';
import { signUpSchema } from '@/features/auth/schema';
import { authClient } from '@/lib/auth-client';

const ERROR_ID = 'register-error';

/** The message for a failed sign-up, by the status and code Better Auth answered with. */
function messageFor(status: number, code: string | undefined): string {
  if (status === 429) return 'Demasiados intentos. Espera unos segundos y vuelve a intentarlo.';
  if (code?.startsWith('USER_ALREADY_EXISTS')) return 'Ya existe una cuenta con ese correo.';
  if (status === 400 || status === 422) return 'Revisa los datos y vuelve a intentarlo.';
  return 'No pudimos crear la cuenta. Revisa tu conexión y vuelve a intentarlo.';
}

/**
 * Posts to Better Auth's own endpoint (/api/auth/sign-up/email), like the
 * login: only that endpoint is rate limited. Better Auth signs the person in
 * on success.
 */
export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signUpSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await authClient.signUp.email(parsed.data);
      if (result.error) {
        setError(messageFor(result.error.status, result.error.code));
        return;
      }
      router.replace(ROUTES.home);
      router.refresh();
    });
  }

  const describedBy = error ? ERROR_ID : undefined;
  const invalid = error ? true : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className='flex flex-col gap-4'>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='name'>Nombre</Label>
        <Input
          id='name'
          name='name'
          autoComplete='name'
          required
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='email'>Correo</Label>
        <Input
          id='email'
          name='email'
          type='email'
          autoComplete='email'
          required
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='password'>Contraseña</Label>
        <Input
          id='password'
          name='password'
          type='password'
          autoComplete='new-password'
          required
          minLength={PASSWORD_MIN_LENGTH}
          aria-invalid={invalid}
          aria-describedby={describedBy ? `${describedBy} password-hint` : 'password-hint'}
        />
        <p id='password-hint' className='text-xs text-muted-foreground'>
          Al menos {PASSWORD_MIN_LENGTH} caracteres.
        </p>
      </div>
      {error ? (
        <p id={ERROR_ID} role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : null}
      <Button type='submit' size='lg' disabled={pending}>
        {pending ? 'Creando la cuenta…' : 'Crear cuenta'}
      </Button>
    </form>
  );
}
