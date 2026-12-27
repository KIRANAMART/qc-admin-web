'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FieldGroup,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { brandName } from '@/features/products/lib/format';
import type { Product } from '@/features/products/types';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import type { Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { useMergeRequest } from '../api/use-merge-request';
import { matchSize, sentSizes } from '../lib/compare';
import { decisionProblem } from '../lib/problems';
import { mergeDefaults, mergeRequestSchema, NEW_SIZE, toMergeBody } from '../schemas/merge-request';
import type { ProductRequest } from '../types';

interface Props {
  request: ProductRequest;
  product: Product;
  onClose: () => void;
  /** Someone else was first: the page must be loaded again. */
  onOutdated: (text: string) => void;
}

/** "Add to existing product?": every size the vendor sent is one of the catalog, or a new one. */
export function MergeDialog({ open, ...props }: Props & { open: boolean }) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && props.onClose()}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl'>
        <MergeForm {...props} onSaving={setSaving} />
      </DialogContent>
    </Dialog>
  );
}

function MergeForm({
  request,
  product,
  onClose,
  onOutdated,
  onSaving
}: Props & { onSaving: (saving: boolean) => void }) {
  const merge = useMergeRequest(request);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = merge.isPending;
  const [defaultValues] = useState(() => mergeDefaults(request, product));

  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: mergeRequestSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await merge.mutateAsync(toMergeBody(product.id, value));
        toast.success(`${request.vendor.name} was added to ${product.name}`);
        onClose();
      } catch (error) {
        if (!showOnSizes(error)) {
          const failed = "Couldn't add the vendor to this product. Try again.";
          setProblem(decisionProblem(error, { failed, onOutdated }));
        }
      } finally {
        onSaving(false);
      }
    }
  });

  /** "sizes.1.barcode" of the backend is the second select here. */
  function showOnSizes(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false;
    const problems = Object.entries(error.fieldErrors).map(([field, [message]]) => ({
      index: Number(/^sizes\.(\d+)\./.exec(field)?.[1] ?? NaN),
      message: message ?? 'Pick another one'
    }));
    if (problems.length === 0 || problems.some(({ index }) => !request.sizes[index])) return false;
    for (const { index, message } of problems) mark(index, message);
    focusFirstError(formRef.current);
    return true;
  }
  const mark = (index: number, message?: string) =>
    form.setFieldMeta(`choices[${index}].packSize`, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta.errorMap, onSubmit: message ? { message } : undefined }
    }));

  const lines = sentSizes(request);
  const photos = request.photos.length;
  const options = [
    ...product.pack_sizes.map(({ id, label, status }) => ({
      value: id,
      label: `Same as ${label}${status === 'hidden' ? ' (hidden)' : ''}`,
      // It must be shown on the product first.
      disabled: status === 'hidden'
    })),
    { value: NEW_SIZE, label: 'Add as a new size' }
  ];
  const hint = (index: number, value: string) => {
    if (value === NEW_SIZE) return 'Added with MRP and barcode, for all stores and vendors';
    const match = matchSize(request.sizes[index]!, product);
    if (!match || match.packSizeId !== value) return undefined;
    return match.same === 'barcode' ? 'Same barcode' : 'Same size';
  };

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Add to ${product.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        // The next answer of the backend decides again.
        request.sizes.forEach((_, index) => mark(index));
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Add to existing product?</DialogTitle>
        <DialogDescription>
          The vendor will sell the product that is already in the catalog.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
          {problem && (
            <AuthBanner tone='error' requestId={problem.requestId}>
              {problem.message}
            </AuthBanner>
          )}
          <div className='flex items-center gap-2.5 rounded-lg border p-2.5 text-sm'>
            <CatalogPicture
              image={product.images[0]?.image ?? null}
              name={product.name}
              className='size-10'
            />
            <span className='flex min-w-0 flex-col'>
              <span className='font-medium break-words'>{product.name}</span>
              <span className='text-muted-foreground text-xs'>
                {product.number}, {brandName(product)}
              </span>
            </span>
          </div>
          {lines.map(({ id, title, barcode }, index) => (
            <div key={id} className='flex flex-col gap-1.5'>
              <form.AppField name={`choices[${index}].packSize`}>
                {(field) => (
                  <field.SelectField
                    label={title}
                    required
                    placeholder='Pick a catalog size'
                    description={
                      hint(index, field.state.value) ??
                      (barcode ? `Barcode ${barcode}` : 'No barcode')
                    }
                    options={options}
                    disabled={saving}
                  />
                )}
              </form.AppField>
            </div>
          ))}
          {photos > 0 && (
            <form.AppField name='addPhotos'>
              {(field) => (
                <field.CheckboxField
                  label={`Add the vendor's ${countOf(photos, 'photo')}`}
                  disabled={saving}
                  description='Leave off when the catalog photos are good'
                />
              )}
            </form.AppField>
          )}
        </FieldGroup>
      </fieldset>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
          Cancel
        </Button>
        <Button type='submit' loading={saving}>
          {saving ? 'Adding…' : 'Add to this product'}
        </Button>
      </DialogFooter>
    </form>
  );
}
