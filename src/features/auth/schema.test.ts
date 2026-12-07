import { describe, expect, it } from 'vitest';

import { PASSWORD_MIN_LENGTH } from '@/features/auth/rules';
import { signInSchema, signUpSchema } from '@/features/auth/schema';

describe('signInSchema', () => {
  it('normalizes the email', () => {
    const parsed = signInSchema.parse({ email: '  Ana@Example.COM ', password: 'x' });
    expect(parsed.email).toBe('ana@example.com');
  });

  it('asks for both fields', () => {
    expect(signInSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
    expect(signInSchema.safeParse({ email: 'ana@example.com', password: '' }).success).toBe(false);
  });
});

describe('signUpSchema', () => {
  const valid = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'p'.repeat(PASSWORD_MIN_LENGTH),
  };

  it('accepts a name, an email and a long enough password', () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it('refuses a short password, saying how long it must be', () => {
    const result = signUpSchema.safeParse({ ...valid, password: 'short' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(String(PASSWORD_MIN_LENGTH));
  });

  it('refuses a blank name', () => {
    expect(signUpSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
  });
});
