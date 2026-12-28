'use client';

import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';

/** A short list to choose from; on a phone it opens the picker of the phone. */
export function SelectField({
  label,
  options,
  required = false,
  disabled = false,
  description
}: {
  label: string;
  options: { value: string; label: string }[];
  required?: boolean;
  disabled?: boolean;
  description?: string;
}) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label={label} required={required} description={description}>
      {(control) => (
        <NativeSelect
          {...control}
          className='w-full'
          disabled={disabled}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
        >
          {options.map(({ value, label: text }) => (
            <NativeSelectOption key={value} value={value}>
              {text}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </FieldShell>
  );
}
