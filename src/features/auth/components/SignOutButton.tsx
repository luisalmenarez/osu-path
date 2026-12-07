import { LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { signOut } from '@/features/auth/actions';

/** Signs out through a Server Action: works before the page hydrates too. */
export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type='submit' variant='ghost' className='w-full justify-start gap-3 max-md:min-h-11'>
        <LogOut aria-hidden />
        Cerrar sesión
      </Button>
    </form>
  );
}
