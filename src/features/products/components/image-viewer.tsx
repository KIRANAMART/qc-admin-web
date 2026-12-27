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
import { MediaPicture } from '@/features/media/components/media-picture';
import { imagePlace } from '../lib/format';
import type { Product } from '../types';

/** One image large. The arrow keys move to the next one, Escape closes. */
export function ImageViewer({
  product,
  title,
  index,
  onMove,
  onClose
}: {
  product: Product;
  title: string;
  /** Null keeps it closed. */
  index: number | null;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const { images } = product;
  const one = index === null ? undefined : images[index];
  const step = (by: number) => {
    const next = (index ?? 0) + by;
    if (next >= 0 && next < images.length) onMove(next);
  };
  return (
    <Dialog open={one !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        className='max-h-[95dvh] overflow-y-auto sm:max-w-xl'
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          if (e.key === 'ArrowRight') step(1);
        }}
      >
        {one && index !== null && (
          <>
            <DialogHeader>
              <DialogTitle>
                Image {index + 1} of {images.length}
              </DialogTitle>
              <DialogDescription>
                {one.image.alt_text ?? title}
                <br />
                {imagePlace(product, index)}
              </DialogDescription>
            </DialogHeader>
            <MediaPicture image={one.image} size='full' alt={one.image.alt_text ?? title} />
            {images.length > 1 && (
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
                  disabled={index === images.length - 1}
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
