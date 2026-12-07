import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';

/** The search: a plain GET form to /u, which redirects to the player's profile. */
export default function SearchPage() {
  return (
    <main className='flex min-h-dvh flex-col items-center justify-center gap-6 p-4'>
      <div className='text-center'>
        <h1 className='text-3xl font-semibold'>{SITE.name}</h1>
        <p className='mt-2 text-muted-foreground'>{SITE.description}</p>
      </div>
      <form action={ROUTES.player} className='flex w-full max-w-sm flex-col gap-2'>
        <Label htmlFor='player'>Escribe tu usuario de osu!</Label>
        <div className='flex gap-2'>
          <Input id='player' name='usuario' required maxLength={32} className='min-h-11' />
          <Button type='submit' className='min-h-11'>
            Ver perfil
          </Button>
        </div>
      </form>
    </main>
  );
}
