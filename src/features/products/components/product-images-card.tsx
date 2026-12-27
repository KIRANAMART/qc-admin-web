'use client';

import { useState } from 'react';
import { MediaPicture } from '@/features/media/components/media-picture';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { imagePlace } from '../lib/format';
import type { Product } from '../types';
import { ImageViewer } from './image-viewer';

/** The images in shop order; a click shows one large. */
export function ProductImagesCard({ product }: { product: Product }) {
  const { images, name } = product;
  const [open, setOpen] = useState<number | null>(null);
  return (
    <InfoCard title='Images'>
      {images.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No images yet.</p>
      ) : (
        <ul className='grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3'>
          {images.map(({ image }, index) => (
            <li key={image.id} className='flex flex-col gap-1.5'>
              <button
                type='button'
                aria-label={`Open image ${index + 1}`}
                onClick={() => setOpen(index)}
                className='focus-visible:ring-ring/50 rounded-lg outline-none focus-visible:ring-3'
              >
                <MediaPicture image={image} alt={image.alt_text ?? ''} />
              </button>
              <span className='text-muted-foreground text-xs'>{imagePlace(product, index)}</span>
            </li>
          ))}
        </ul>
      )}
      <ImageViewer
        product={product}
        title={name}
        index={open}
        onMove={setOpen}
        onClose={() => setOpen(null)}
      />
    </InfoCard>
  );
}
