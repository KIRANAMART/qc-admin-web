import Image from 'next/image';
import { cn } from '@/lib/utils';

/** A photo the vendor sent, small. Its link is signed and works for about an hour. */
export function PhotoThumb({
  url,
  alt = '',
  className
}: {
  url: string | null;
  alt?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border text-[0.625rem]',
        className
      )}
    >
      {url ? (
        <Image
          src={url}
          alt={alt}
          width={160}
          height={160}
          unoptimized
          className='size-full object-contain'
        />
      ) : (
        'No photo'
      )}
    </span>
  );
}
