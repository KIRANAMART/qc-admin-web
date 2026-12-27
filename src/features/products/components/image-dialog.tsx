'use client';

import { useSelector } from '@tanstack/react-form';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { MAX_ALT_TEXT } from '@/features/media/lib/format';
import { useProductForm } from '../hooks/use-product-form';
import { packSizeName } from '../schemas/product';
import { FieldShell } from './field-shell';
import { FormPicture } from './form-picture';

/** One image of the product: crop, place, alt text and the pack size it shows (CAT-W2.2). */
export function ImageDialog({
  imageId,
  previews,
  asked,
  canCrop = () => true,
  onCrop,
  onClose
}: {
  /** Null keeps the dialog closed. */
  imageId: string | null;
  previews: Record<string, string>;
  asked: Attribute[];
  canCrop?: (id: string) => boolean;
  onCrop: (id: string) => void;
  onClose: () => void;
}) {
  const form = useProductForm();
  const images = useSelector(form.store, ({ values }) => values.images);
  const rows = useSelector(form.store, ({ values }) => values.packSizes);
  const index = images.findIndex(({ image }) => image.id === imageId);
  const one = images[index];
  return (
    <Dialog open={one !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className='max-h-[95dvh] overflow-y-auto'>
        {one && (
          <>
            <DialogHeader>
              <DialogTitle>
                Image {index + 1} of {images.length}
              </DialogTitle>
              <DialogDescription className='break-all'>{one.image.file_name}</DialogDescription>
            </DialogHeader>
            <div className='flex items-center gap-4'>
              <div className='w-28 shrink-0'>
                <FormPicture image={one.image} preview={previews[one.image.id]} />
              </div>
              <div className='flex flex-wrap gap-2'>
                {one.image.status !== 'failed' && canCrop(one.image.id) && (
                  <Button type='button' variant='outline' onClick={() => onCrop(one.image.id)}>
                    Crop
                  </Button>
                )}
                {index > 0 && (
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => void form.moveFieldValues('images', index, 0)}
                  >
                    Make main
                  </Button>
                )}
              </div>
            </div>
            <form.AppField key={`alt-${index}`} name={`images[${index}].altText`}>
              {(field) => (
                <field.TextareaField
                  label='Alt text'
                  rows={2}
                  maxLength={MAX_ALT_TEXT}
                  placeholder='Made from the product name if you leave it empty'
                  description={`Read out to blind customers and used by Google. ${field.state.value.length} of ${MAX_ALT_TEXT}`}
                />
              )}
            </form.AppField>
            <form.AppField key={`size-${index}`} name={`images[${index}].packSizeKey`}>
              {(field) => (
                <FieldShell
                  label='Show for'
                  description='All sizes, or only when the customer picks this one'
                >
                  {(control) => (
                    <NativeSelect
                      {...control}
                      className='w-full'
                      value={field.state.value ?? ''}
                      onChange={(e) => field.handleChange(e.target.value || null)}
                    >
                      <NativeSelectOption value=''>All sizes</NativeSelectOption>
                      {rows.map((row) => {
                        const name = packSizeName(row, asked);
                        return (
                          name && (
                            <NativeSelectOption key={row.key} value={row.key}>
                              {name}
                            </NativeSelectOption>
                          )
                        );
                      })}
                    </NativeSelect>
                  )}
                </FieldShell>
              )}
            </form.AppField>
            <DialogFooter>
              <Button
                type='button'
                variant='destructive'
                onClick={() => {
                  onClose();
                  void form.removeFieldValue('images', index);
                }}
              >
                Remove from product
              </Button>
              <Button type='button' onClick={onClose}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
