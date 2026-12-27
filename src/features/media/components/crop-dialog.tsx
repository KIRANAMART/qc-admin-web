'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Skeleton,
  toast
} from '@kiranamart/ui-web';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useMediaImage } from '../api/use-media-image';
import { MIN_PRODUCT_PIXELS } from '../lib/crop';
import type { MediaImage } from '../types';
import { CropTool } from './crop-tool';

/** Cuts a square out of the original, which is kept, so it can be done again (CAT-W2). */
export function CropDialog({
  imageId,
  min = MIN_PRODUCT_PIXELS,
  left = 1,
  onSkipAll,
  onClose
}: {
  /** Null keeps the dialog closed. */
  imageId: string | null;
  /** Smallest square that is allowed. */
  min?: number;
  /** How many pictures wait for the tool, this one included. */
  left?: number;
  onSkipAll?: () => void;
  /** Gets the changed picture, or nothing when it was left as it is. */
  onClose: (changed?: MediaImage) => void;
}) {
  return (
    <Dialog open={imageId !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className='max-h-[95dvh] overflow-y-auto sm:max-w-2xl'>
        {imageId && (
          <Body
            key={imageId}
            id={imageId}
            min={min}
            left={left}
            onSkipAll={onSkipAll}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({
  id,
  min,
  left,
  onSkipAll,
  onClose
}: {
  id: string;
  min: number;
  left: number;
  onSkipAll?: () => void;
  onClose: (changed?: MediaImage) => void;
}) {
  const query = useMediaImage(id);
  const image = query.data;
  return (
    <>
      <DialogHeader>
        <DialogTitle className='break-words'>
          {image ? `Crop ${image.file_name}` : 'Crop image'}
        </DialogTitle>
        <DialogDescription>
          Shop images are always square. Without a crop the whole picture is shown on white.
        </DialogDescription>
      </DialogHeader>
      {left > 1 && onSkipAll && (
        <div className='text-muted-foreground flex items-center justify-between gap-3 text-sm'>
          {left} images are not square.
          <Button type='button' variant='outline' size='sm' onClick={onSkipAll}>
            Skip all
          </Button>
        </div>
      )}
      {image ? (
        <CropTool
          image={image}
          min={min}
          onReload={() => void query.refetch()}
          onDone={(changed) => {
            toast.success('Crop saved. The new picture is ready in a minute.');
            onClose(changed);
          }}
          onCancel={() => onClose()}
        />
      ) : query.isError ? (
        <LoadError what='this image' error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Skeleton role='status' aria-label='Loading image' className='h-72 w-full' />
      )}
    </>
  );
}
