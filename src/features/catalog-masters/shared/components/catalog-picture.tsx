import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { CatalogImage } from '../types';

/** Small square picture in a list, or the first letter of the name while there is none. */
export function CatalogPicture({
  image,
  name,
  className
}: {
  /** Pricing has only the addresses, not the whole library image. */
  image: Pick<CatalogImage, 'sizes'> | null;
  name: string;
  className?: string;
}) {
  const url = image?.sizes?.thumb;
  return (
    <span
      aria-hidden='true'
      className={cn(
        'bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border text-sm font-semibold',
        className
      )}
    >
      {url ? (
        // The backend already made the right size, and the address may be a signed one.
        <Image src={url} alt='' width={64} height={64} unoptimized className='size-full' />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}
