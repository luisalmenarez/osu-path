import Image from 'next/image';

/**
 * An osu! avatar from a.ppy.sh (the CSP allows it), over the player's initial: the initial shows
 * while it loads, and stays if it fails (a broken image with an empty alt draws nothing).
 */
export function Avatar({ src, name, size }: { src: string; name: string; size: number }) {
  return (
    <span
      className='relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-muted'
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden
        className='text-gradient font-heading font-bold'
        style={{ fontSize: size / 2.2 }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
      <Image
        src={src}
        alt=''
        width={size}
        height={size}
        unoptimized
        className='absolute inset-0 size-full object-cover'
      />
    </span>
  );
}
