/** The profile's sections and their height, in px. */
const BLOCKS = { player: 128, style: 96, comfort: 96, aimSpeed: 48, topPlays: 160 };

/** The profile's skeleton while the osu! API answers. */
export default function PlayerLoading() {
  return (
    <main aria-busy className='mx-auto flex max-w-3xl flex-col gap-4 p-4'>
      <span className='sr-only'>Cargando el perfil…</span>
      {Object.entries(BLOCKS).map(([name, height]) => (
        <div
          key={name}
          className='rounded-xl bg-muted motion-safe:animate-pulse'
          style={{ height }}
        />
      ))}
    </main>
  );
}
