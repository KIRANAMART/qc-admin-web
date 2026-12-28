'use client';

import { FieldError, Input, useFieldInvalid } from '@kiranamart/ui-web';
import { useFieldContext } from '@/lib/form-context';

/**
 * An amount in a row of steps. The heading of the column is its visible label; the error goes below
 * the row, where it has space.
 */
export function AmountBox({ label, disabled }: { label: string; disabled: boolean }) {
  const field = useFieldContext<string>();
  const invalid = useFieldInvalid();
  const errorId = `${field.name}-error`;
  return (
    <div className='contents'>
      <Input
        name={field.name}
        aria-label={label}
        value={field.state.value}
        disabled={disabled}
        inputMode='numeric'
        autoComplete='off'
        maxLength={6}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
      />
      {invalid && (
        <FieldError
          id={errorId}
          className='order-last col-span-full'
          errors={field.state.meta.errors as ({ message?: string } | undefined)[]}
        />
      )}
    </div>
  );
}
