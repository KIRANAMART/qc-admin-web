import { Badge } from '@kiranamart/ui-web';
import { usesText } from '../lib/format';
import type { MediaImage } from '../types';
import { MediaPicture } from './media-picture';

/** One picture of the library; opens its panel. */
export function MediaTile({ image, onOpen }: { image: MediaImage; onOpen: () => void }) {
  return (
    <button
      type='button'
      onClick={onOpen}
      className='hover:bg-muted/50 focus-visible:ring-ring/50 flex min-w-0 flex-col gap-1.5 rounded-xl border p-2 text-left outline-none focus-visible:ring-3'
    >
      <span className='relative'>
        <MediaPicture image={image} />
        {image.status !== 'ready' && (
          <Badge
            variant={image.status === 'failed' ? 'destructive' : 'secondary'}
            className='absolute top-1.5 left-1.5'
          >
            {image.status === 'failed' ? 'Failed' : 'Working on it'}
          </Badge>
        )}
      </span>
      <span className='truncate text-sm font-medium' title={image.file_name}>
        {image.file_name}
      </span>
      <span className='text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs'>
        {usesText(image.uses)}
        {image.uses > 0 && !image.alt_text && <span>· No alt text</span>}
      </span>
    </button>
  );
}
