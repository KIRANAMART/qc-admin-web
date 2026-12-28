'use client';

import type { ComponentProps } from 'react';
import {
  Field,
  FieldError,
  FieldLabel,
  Input,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';

/**
 * A text box in a line of a table. Its label is on the phone only; screen readers always get the
 * longer `name`.
 */
export function CellInput({
  label,
  name,
  className,
  ...input
}: {
  label: string;
  name: string;
  className?: string;
} & Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'name'>) {
  const field = useFieldContext<string>();
  const invalid = useFieldInvalid();
  const errorId = `${field.name}-error`;
  return (
    <Field data-invalid={invalid || undefined} className={cn('gap-1', className)}>
      <FieldLabel htmlFor={field.name} aria-hidden='true' className='md:hidden'>
        {label}
      </FieldLabel>
      <Input
        {...input}
        id={field.name}
        aria-label={name}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        autoComplete='off'
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
      />
      {invalid && <FieldError id={errorId} errors={field.state.meta.errors} />}
    </Field>
  );
}
