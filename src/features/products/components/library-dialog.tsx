'use client';

import { useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input
} from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { useLibrary } from '@/features/media/api/use-library';
import { MediaGridSkeleton } from '@/features/media/components/media-grid';
import { MediaPicture } from '@/features/media/components/media-picture';
import { MIN_PRODUCT_PIXELS, usablePixels } from '@/features/media/lib/crop';
import type { MediaImage } from '@/features/media/types';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

/** Picks images that are already in the media library (CAT-W2.2 "From the library"). */
export function LibraryDialog({
  open,
  room,
  used,
  onAdd,
  onClose
}: {
  open: boolean;
  /** How many more images fit on the product. */
  room: number;
  /** Ids that are on the product already. */
  used: string[];
  onAdd: (images: MediaImage[]) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className='flex max-h-[95dvh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Pick from the library</DialogTitle>
          <DialogDescription>
            Newest first. {countOf(room, 'more image')} can go on this product.
          </DialogDescription>
        </DialogHeader>
        {open && <Body room={room} used={used} onAdd={onAdd} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

/** Why a picture can't be picked; null when it can. */
function problem(image: MediaImage, used: string[]): string | null {
  if (used.includes(image.id)) return 'Already added';
  if (image.status === 'failed') return 'Could not be read';
  return usablePixels(image) < MIN_PRODUCT_PIXELS ? 'Too small' : null;
}

function Body({
  room,
  used,
  onAdd,
  onClose
}: {
  room: number;
  used: string[];
  onAdd: (images: MediaImage[]) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<MediaImage[]>([]);
  const library = useLibrary(useDebounce(search, 300));
  const images = library.data?.pages.flatMap(({ data }) => data) ?? [];

  const results = () => {
    if (library.isPending) return <MediaGridSkeleton />;
    if (library.isError && images.length === 0) {
      return (
        <LoadError what='images' error={library.error} onRetry={() => void library.refetch()} />
      );
    }
    if (images.length === 0) {
      return (
        <p role='status' className='text-muted-foreground py-8 text-center text-sm'>
          {search.trim() ? 'No image matches.' : 'There are no images yet.'}
        </p>
      );
    }
    return (
      <>
        <ul
          aria-label='Images'
          className='grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3'
        >
          {images.map((image) => {
            const checked = picked.some(({ id }) => id === image.id);
            const wrong = problem(image, used);
            const disabled = wrong !== null || (!checked && picked.length >= room);
            return (
              <li key={image.id}>
                <label
                  className={cn(
                    'has-focus-visible:ring-ring/50 relative flex cursor-pointer flex-col gap-1 rounded-lg border p-1.5 has-focus-visible:ring-3',
                    checked && 'border-primary',
                    disabled && 'cursor-not-allowed opacity-60'
                  )}
                >
                  <MediaPicture image={image} />
                  <Checkbox
                    aria-label={image.file_name}
                    className='bg-background absolute top-2.5 right-2.5'
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(isOn) =>
                      setPicked((all) =>
                        isOn ? [...all, image] : all.filter(({ id }) => id !== image.id)
                      )
                    }
                  />
                  <span className='truncate text-xs' title={image.file_name}>
                    {image.file_name}
                  </span>
                  {wrong && <span className='text-muted-foreground text-xs'>{wrong}</span>}
                </label>
              </li>
            );
          })}
        </ul>
        {library.hasNextPage && (
          <Button
            type='button'
            variant='outline'
            className='self-center'
            loading={library.isFetchingNextPage}
            onClick={() => void library.fetchNextPage()}
          >
            Show more
          </Button>
        )}
      </>
    );
  };

  return (
    <>
      <Input
        type='search'
        aria-label='Search images'
        placeholder='Search file name, alt text or product'
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className='-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1'>{results()}</div>
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          Cancel
        </Button>
        <Button
          type='button'
          disabled={picked.length === 0}
          onClick={() => {
            onAdd(picked);
            onClose();
          }}
        >
          {picked.length === 0 ? 'Add images' : `Add ${countOf(picked.length, 'image')}`}
        </Button>
      </DialogFooter>
    </>
  );
}
