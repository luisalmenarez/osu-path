import type { ReactNode } from 'react';

import { AppShell } from '@/components/layouts/AppShell';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { requireSession } from '@/lib/session';

export default async function PrivateLayout({ children }: Readonly<{ children: ReactNode }>) {
  // The check that counts: the proxy only looked for the cookie.
  const { user } = await requireSession();

  return (
    <AppShell user={{ name: user.name, email: user.email }} footer={<SignOutButton />}>
      {children}
    </AppShell>
  );
}
