'use client';

import { Input } from '@kiranamart/ui-web';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';
import { NOTE_MAX } from '../schemas/note';

/** Why a setting was changed; the field `note` of a panel form. */
export function NoteField({
  disabled,
  description = 'For staff, in the change history'
}: {
  disabled: boolean;
  description?: string;
}) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label='Note' description={description}>
      {(control) => (
        <Input
          {...control}
          name={field.name}
          value={field.state.value}
          disabled={disabled}
          maxLength={NOTE_MAX}
          autoComplete='off'
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      )}
    </FieldShell>
  );
}
