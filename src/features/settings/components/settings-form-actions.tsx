'use client';

import { SubmitButton } from '@kiranamart/ui-web';
import { Button } from '@kiranamart/ui-web';
import { useFormContext } from '@/lib/form-context';

/** Save + discard for a settings form. Render inside `form.AppForm`. */
export function SettingsFormActions({ label = 'Save changes' }: { label?: string }) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(state) => state.isDirty}>
      {(isDirty) => (
        <div className='flex flex-wrap items-center gap-2'>
          <SubmitButton disabled={!isDirty}>{label}</SubmitButton>
          {isDirty && (
            <Button type='button' variant='ghost' onClick={() => form.reset()}>
              Discard
            </Button>
          )}
        </div>
      )}
    </form.Subscribe>
  );
}
