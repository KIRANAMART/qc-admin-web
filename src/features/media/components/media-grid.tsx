import { Skeleton } from '@kiranamart/ui-web';
import type { MediaImage } from '../types';
import { MediaTile } from './media-tile';

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

export function MediaGrid({
  images,
  onOpen
}: {
  images: MediaImage[];
  onOpen: (image: MediaImage) => void;
}) {
  return (
    <ul aria-label='Images' className={GRID}>
      {images.map((image) => (
        <li key={image.id} className='grid min-w-0'>
          <MediaTile image={image} onOpen={() => onOpen(image)} />
        </li>
      ))}
    </ul>
  );
}

export function MediaGridSkeleton() {
  return (
    <div role='status' aria-label='Loading images' className={GRID}>
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className='flex flex-col gap-2 rounded-xl border p-2'>
          <Skeleton className='aspect-square w-full' />
          <Skeleton className='h-3 w-28' />
          <Skeleton className='h-3 w-16' />
        </div>
      ))}
    </div>
  );
}
