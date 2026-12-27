'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { z } from 'zod';
import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { useUpdateImage } from '../api/use-update-image';
import { MAX_ALT_TEXT, productsUsing } from '../lib/format';
import type { MediaImageDetail } from '../types';

/** What the picture shows, in words. A picture on a product always needs it. */
export function AltTextForm({
  image,
  onReload
}: {
  image: MediaImageDetail;
  onReload: () => void;
}) {
  const update = useUpdateImage();
  const needed = productsUsing(image) > 0;
  const form = useAppForm({
    defaultValues: { altText: image.alt_text ?? '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({
        altText: z
          .string()
          .trim()
          .min(needed ? 1 : 0, 'Say in a few words what the picture shows')
          .max(MAX_ALT_TEXT, `Enter up to ${MAX_ALT_TEXT} letters`)
      })
    },
    onSubmit: async ({ value }) => {
      try {
        await update.mutateAsync({ image, altText: value.altText });
        toast.success('Alt text saved');
        form.reset({ altText: value.altText.trim() });
      } catch {
        // Shown above the field.
      }
    }
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(mayLeave);
  const { error } = update;

  return (
    <form
      noValidate
      aria-label='Alt text'
      className='flex flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {error && (
        <AuthBanner
          tone={conflict(error) ? 'warning' : 'error'}
          requestId={error instanceof ApiError && !conflict(error) ? error.requestId : undefined}
        >
          {error.message}{' '}
          {conflict(error) && (
            <button
              type='button'
              className='font-medium underline'
              onClick={() => {
                update.reset();
                onReload();
              }}
            >
              Reload
            </button>
          )}
        </AuthBanner>
      )}
      <form.AppField
        name='altText'
        children={(field) => (
          <field.TextareaField
            label='Alt text'
            required={needed}
            rows={2}
            maxLength={MAX_ALT_TEXT}
            showCount
            disabled={update.isPending}
            placeholder='What does the picture show?'
            description='Read out to blind customers and used by Google'
          />
        )}
      />
      <form.Subscribe selector={(state) => state.isDefaultValue}>
        {(unchanged) => (
          <Button
            type='submit'
            className='self-start'
            loading={update.isPending}
            disabled={unchanged}
          >
            Save alt text
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}

const conflict = (error: Error) =>
  error instanceof ApiError && error.code === 'IMAGE_VERSION_CONFLICT';
