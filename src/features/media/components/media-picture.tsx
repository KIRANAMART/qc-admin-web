import Image from 'next/image';
import type { CatalogImage } from '@/features/catalog-masters/shared/types';
import { cn } from '@/lib/utils';

/** A picture in its square, or why there is none yet. */
export function MediaPicture({
  image,
  size = 'card',
  preview,
  alt = '',
  className
}: {
  image: Pick<CatalogImage, 'sizes' | 'status'>;
  size?: 'thumb' | 'card' | 'full';
  /** The chosen file itself, while the shop sizes are still being made. */
  preview?: string;
  alt?: string;
  className?: string;
}) {
  const url = image.sizes?.[size] ?? preview;
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground flex aspect-square border items-center justify-center overflow-hidden rounded-lg text-center text-xs',
        className
      )}
    >
      {url ? (
        // The backend already made the right size, and the address may be a signed one.
        <Image
          src={url}
          alt={alt}
          width={480}
          height={480}
          unoptimized
          className='size-full object-contain'
        />
      ) : image.status === 'failed' ? (
        'Could not be read'
      ) : (
        'Working on it'
      )}
    </span>
  );
}
