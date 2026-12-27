'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import type { Product } from '@/features/products/types';
import { cn } from '@/lib/utils';
import type { ProductRequest } from '../types';
import { PhotoThumb } from './photo-thumb';

/** A vendor photo large, beside the catalog's. The arrow keys move to the next one, Escape closes. */
export function PhotoViewer({
  request,
  product,
  index,
  onMove,
  onClose
}: {
  request: ProductRequest;
  product: Product | null;
  /** Null keeps it closed. */
  index: number | null;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const { photos } = request;
  const photo = index === null ? undefined : photos[index];
  const images = product?.images ?? [];
  // The same place when there is one: front beside front, back beside back.
  const place = images[index ?? 0] ? (index ?? 0) : 0;
  const saved = images[place];
  const step = (by: number) => {
    const next = (index ?? 0) + by;
    if (next >= 0 && next < photos.length) onMove(next);
  };
  return (
    <Dialog open={photo !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        className={cn('max-h-[95dvh] overflow-y-auto', saved ? 'sm:max-w-3xl' : 'sm:max-w-xl')}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          if (e.key === 'ArrowRight') step(1);
        }}
      >
        {photo && index !== null && (
          <>
            <DialogHeader>
              <DialogTitle>
                Photo {index + 1} of {photos.length}
              </DialogTitle>
              <DialogDescription className='break-all'>{photo.file_name}</DialogDescription>
            </DialogHeader>
            <div className={cn('grid gap-4', saved && 'grid-cols-2')}>
              <Large
                url={photo.url}
                alt={`${request.name}, photo ${index + 1}`}
                text={`From the vendor, ${photo.width} x ${photo.height} px`}
              />
              {saved && product && (
                <Large
                  url={saved.image.sizes?.full ?? null}
                  alt={saved.image.alt_text ?? product.name}
                  text={
                    place === 0
                      ? 'In the catalog, main image'
                      : `In the catalog, image ${place + 1}`
                  }
                />
              )}
            </div>
            {photos.length > 1 && (
              <div className='flex justify-between'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={index === 0}
                  onClick={() => step(-1)}
                >
                  <Icons.chevronLeft className='size-4' aria-hidden='true' />
                  Previous
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  disabled={index === photos.length - 1}
                  onClick={() => step(1)}
                >
                  Next
                  <Icons.chevronRight className='size-4' aria-hidden='true' />
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const Large = ({ url, alt, text }: { url: string | null; alt: string; text: string }) => (
  <figure className='flex min-w-0 flex-col gap-2'>
    <PhotoThumb url={url} alt={alt} className='aspect-square size-auto w-full rounded-lg' />
    <figcaption className='text-muted-foreground text-xs'>{text}</figcaption>
  </figure>
);
