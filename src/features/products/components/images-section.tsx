'use client';

import { useSelector } from '@tanstack/react-form';
import { Badge, Button, FieldError } from '@kiranamart/ui-web';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { DragHandle, DropLine } from '@/features/catalog-masters/shared/components/drag-handle';
import { useDragOrder } from '@/features/catalog-masters/shared/hooks/use-drag-order';
import { DropHint } from '@/features/media/components/drop-hint';
import { UploadButton } from '@/features/media/components/upload-button';
import { useFileDrop } from '@/features/media/hooks/use-file-drop';
import { cn } from '@/lib/utils';
import type { FormImages } from '../hooks/use-form-images';
import { useProductForm } from '../hooks/use-product-form';
import { MAX_IMAGES, packSizeName } from '../schemas/product';
import { FormPicture } from './form-picture';
import { FormSection } from './form-section';
import { UploadTile } from './upload-tile';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(7.75rem,1fr))] gap-4';

/** Up to 8 square images, the main one first; a click on one opens its details. */
export function ImagesSection({
  images: { uploads, previews, addFiles, room },
  asked,
  locked,
  dropDisabled,
  onOpen,
  onLibrary
}: {
  images: FormImages;
  /** Attributes in the name of a pack size. */
  asked: Attribute[];
  locked: boolean;
  /** A dialog lies over the form. */
  dropDisabled: boolean;
  onOpen: (imageId: string) => void;
  onLibrary: () => void;
}) {
  const form = useProductForm();
  const images = useSelector(form.store, ({ values }) => values.images);
  const rows = useSelector(form.store, ({ values }) => values.packSizes);
  const order = useDragOrder({
    grid: true,
    ids: images.map(({ image }) => image.id),
    disabled: locked,
    onMove: (from, to) => void form.moveFieldValues('images', from, to)
  });
  const over = useFileDrop({
    disabled: locked || dropDisabled,
    onDrop: addFiles
  });
  const open = uploads.uploads.filter(({ state }) => state !== 'done');
  const full = locked || room() === 0;
  const none = images.length === 0 && open.length === 0;

  const shownFor = (key: string | null) => {
    const row = rows.find((one) => one.key === key);
    return row ? packSizeName(row, asked) || 'One pack size' : 'All sizes';
  };

  return (
    <FormSection title='Images'>
      <form.AppField name='images'>
        {(field) => {
          const { errors } = field.state.meta;
          return (
            <div
              id='images'
              tabIndex={-1}
              data-problem={errors.length > 0 || undefined}
              className='relative flex flex-col gap-3 outline-none'
            >
              <ul aria-label='Images' className={GRID}>
                {images.map(({ image, packSizeKey }, index) => (
                  <li
                    key={image.id}
                    ref={order.itemRef(image.id)}
                    className={cn(
                      'relative flex min-w-0 flex-col gap-1.5',
                      order.dragging === index && 'opacity-50'
                    )}
                  >
                    <DropLine upright at={order.lineAt(index)} />
                    <button
                      type='button'
                      disabled={locked}
                      aria-label={`Image ${index + 1}: ${image.file_name}`}
                      onClick={() => onOpen(image.id)}
                      className='focus-visible:ring-ring/50 rounded-lg outline-none focus-visible:ring-3'
                    >
                      <FormPicture image={image} preview={previews[image.id]} />
                    </button>
                    {index === 0 && (
                      <Badge className='pointer-events-none absolute top-1.5 right-1.5'>Main</Badge>
                    )}
                    <div className='flex items-center justify-between gap-1'>
                      <span className='text-muted-foreground min-w-0 truncate text-xs'>
                        {shownFor(packSizeKey)}
                      </span>
                      <DragHandle name={`image ${index + 1}`} order={order} index={index} />
                    </div>
                  </li>
                ))}
                {open.map((upload) => (
                  <UploadTile
                    key={upload.key}
                    upload={upload}
                    onRetry={() => uploads.retry(upload.key)}
                    onRemove={() => uploads.remove(upload.key)}
                  />
                ))}
                {(none || !full) && (
                  <li
                    className={cn(
                      'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-2',
                      none ? 'col-span-full min-h-32' : 'aspect-square',
                      errors.length > 0 && 'border-destructive'
                    )}
                  >
                    {none && (
                      <span className='text-muted-foreground text-sm max-md:hidden'>
                        Drop images here
                      </span>
                    )}
                    <div className={cn('flex gap-2', none ? 'flex-row' : 'flex-col')}>
                      <UploadButton variant='outline' size='sm' disabled={full} onFiles={addFiles}>
                        Upload
                      </UploadButton>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        disabled={full}
                        onClick={onLibrary}
                      >
                        From library
                      </Button>
                    </div>
                  </li>
                )}
              </ul>
              {errors.length > 0 && (
                <FieldError errors={errors as ({ message?: string } | undefined)[]} />
              )}
              <p className='text-muted-foreground text-sm'>
                JPG, PNG or WebP, at least 800 x 800 px, up to 10 MB each, up to {MAX_IMAGES}. A
                plain white background looks best. Drag to change the order, the first one is the
                main image.
              </p>
              {over !== null && <DropHint files={over} />}
            </div>
          );
        }}
      </form.AppField>
    </FormSection>
  );
}
