'use client';

import { useState, type ComponentProps } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  describedBy,
  fieldIds
} from '@kiranamart/ui-web';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@/lib/form-context';

type PasswordFieldProps = BaseFieldProps &
  Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'onBlur' | 'type'>;

/** Password input with a Show/Hide button (IAM-W1). Same markup as ui-web TextField. */
export function PasswordField({ label, description, required, ...inputProps }: PasswordFieldProps) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const [visible, setVisible] = useState(false);
  const ids = fieldIds(field.name);

  return (
    <Field data-invalid={isInvalid} data-disabled={inputProps.disabled || undefined}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && <span aria-hidden='true'> *</span>}
      </FieldLabel>
      <div className='relative'>
        <Input
          id={field.name}
          name={field.name}
          type={visible ? 'text' : 'password'}
          value={field.state.value ?? ''}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={isInvalid || undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(field.name, !!description, isInvalid)}
          className='pr-16'
          {...inputProps}
        />
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='absolute top-1/2 right-1 -translate-y-1/2'
          // Visible text only (no aria-label), so getByLabel('Password') finds just the input.
          aria-pressed={visible}
          aria-controls={field.name}
          disabled={inputProps.disabled}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? 'Hide' : 'Show'}
        </Button>
      </div>
      {description && <FieldDescription id={ids.description}>{description}</FieldDescription>}
      {isInvalid && <FieldError id={ids.error} errors={field.state.meta.errors} />}
    </Field>
  );
}
