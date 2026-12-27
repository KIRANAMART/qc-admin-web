'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
  Spinner,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { cn } from '@/lib/utils';
import { useUploadImage } from '../api/use-upload-image';
import { IMAGE_TYPES, imageFileProblem } from '../lib/image-file';
import type { CatalogImage, ImagePurpose } from '../types';

/**
 * One optional picture (category image, brand logo). A chosen file goes to the media library at
 * once; the form only saves which picture it is.
 */
export function ImageField({
  label,
  usedFor,
  disabled = false
}: {
  label: string;
  usedFor: ImagePurpose;
  disabled?: boolean;
}) {
  const field = useFieldContext<CatalogImage | null>();
  const isInvalid = useFieldInvalid();
  const upload = useUploadImage(usedFor);
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** The chosen file itself: the shop sizes are made in the background and come later. */
  const [chosen, setChosen] = useState<{ imageId: string; url: string } | null>(null);
  useEffect(() => () => void (chosen && URL.revokeObjectURL(chosen.url)), [chosen]);

  const image = field.state.value;
  const preview = image && chosen?.imageId === image.id ? chosen.url : (image?.sizes?.card ?? null);

  const choose = async (file: File) => {
    const wrong = imageFileProblem(file);
    setProblem(wrong);
    if (wrong) return;
    try {
      const saved = await upload.mutateAsync(file);
      setChosen({ imageId: saved.id, url: URL.createObjectURL(file) });
      field.handleChange(saved);
    } catch (error) {
      if (error instanceof ApiError && error.status !== 401 && error.status !== 403) {
        setProblem(error.message);
      } else void handleApiError(error, undefined, 'mutation');
    }
  };

  const locked = disabled || upload.isPending;
  return (
    <FieldSet>
      <FieldLegend variant='label'>
        {label} <span className='text-muted-foreground font-normal'>(optional)</span>
      </FieldLegend>
      <Field data-invalid={isInvalid || problem !== null || undefined}>
        <div className='flex items-center gap-4'>
          <span
            className={cn(
              'bg-muted text-muted-foreground flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border',
              !image && 'border-dashed',
              (problem || isInvalid) && 'border-destructive'
            )}
          >
            {upload.isPending ? (
              <Spinner aria-label='Uploading' />
            ) : preview ? (
              <Image
                src={preview}
                alt={`${label} preview`}
                width={192}
                height={192}
                unoptimized
                className='size-full object-contain'
              />
            ) : (
              <Icons.media className='size-6' aria-hidden='true' />
            )}
          </span>
          <div className='flex min-w-0 flex-col items-start gap-2'>
            <div className='flex flex-wrap gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                aria-label={image ? `Replace ${label.toLowerCase()}` : undefined}
                disabled={locked}
                onClick={() => input.current?.click()}
              >
                {upload.isPending ? 'Uploading…' : image ? 'Replace' : 'Choose image'}
              </Button>
              {image && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  aria-label={`Remove ${label.toLowerCase()}`}
                  disabled={locked}
                  onClick={() => {
                    setProblem(null);
                    field.handleChange(null);
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
            {image && !preview && (
              <p className='text-muted-foreground text-xs'>
                {image.status === 'failed'
                  ? 'This image could not be read. Replace it.'
                  : 'This image is still being prepared.'}
              </p>
            )}
            <FieldDescription className='text-xs'>
              Square JPG, PNG or WebP, at least 512 px, up to 2 MB
            </FieldDescription>
          </div>
        </div>
        <input
          ref={input}
          type='file'
          accept={IMAGE_TYPES.join(',')}
          aria-label={`Choose ${label.toLowerCase()}`}
          className='sr-only'
          tabIndex={-1}
          disabled={locked}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // The same file can be chosen again after a problem.
            e.target.value = '';
            if (file) void choose(file);
          }}
        />
        {problem ? (
          <FieldError>{problem}</FieldError>
        ) : (
          isInvalid && <FieldError errors={field.state.meta.errors} />
        )}
      </Field>
    </FieldSet>
  );
}
