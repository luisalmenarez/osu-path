import { z } from 'zod';

import { PASSWORD_MIN_LENGTH } from '@/features/auth/rules';

/** The login form: the same schema checks it in the browser before it is sent. */
export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Escribe un correo válido.')),
  password: z.string().min(1, 'Escribe tu contraseña.'),
});

export type SignInInput = z.infer<typeof signInSchema>;

/** The sign-up form, checked in the browser; Better Auth checks it again on the server. */
export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre.').max(100, 'El nombre es demasiado largo.'),
  email: z.string().trim().toLowerCase().pipe(z.email('Escribe un correo válido.')),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `La contraseña necesita al menos ${PASSWORD_MIN_LENGTH} caracteres.`)
    .max(128, 'La contraseña es demasiado larga.'),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
