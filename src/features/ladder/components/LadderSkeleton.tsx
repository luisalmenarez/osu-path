/** The goal, the simulator and the list while the ranking is read, with the shape of each. */
export function LadderSkeleton({ label }: { label: string }) {
  const block = 'tile motion-safe:animate-pulse';
  return (
    <>
      <span role='status' className='sr-only'>
        {label}
      </span>
      <div className={`${block} h-[420px] min-[1001px]:col-span-7`} />
      <div className={`${block} h-[560px] min-[1001px]:col-span-5`} />
      <div className={`${block} h-[900px] min-[1001px]:col-span-7`} />
    </>
  );
}
