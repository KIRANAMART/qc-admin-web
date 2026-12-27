import type { ReactNode } from 'react';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';

/** Label, control, help and error of one field, for controls ui-web has no field for. */
export function FieldShell({
  label,
  required = false,
  description,
  labelClassName,
  className,
  children
}: {
  label: string;
  required?: boolean;
  description?: ReactNode;
  labelClassName?: string;
  className?: string;
  /** Gets what the control needs: id, aria-invalid, aria-describedby. */
  children: (control: ControlProps) => ReactNode;
}) {
  const field = useFieldContext<unknown>();
  const isInvalid = useFieldInvalid();
  const { name } = field;
  const ids = [description && `${name}-help`, isInvalid && `${name}-error`].filter(Boolean);
  return (
    <Field data-invalid={isInvalid || undefined} className={className}>
      <FieldLabel htmlFor={name} className={labelClassName}>
        {label}
        {required && <span aria-hidden='true'> *</span>}
      </FieldLabel>
      {children({
        id: name,
        'aria-invalid': isInvalid || undefined,
        'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined
      })}
      {description && <FieldDescription id={`${name}-help`}>{description}</FieldDescription>}
      {isInvalid && (
        <FieldError
          id={`${name}-error`}
          errors={field.state.meta.errors as ({ message?: string } | undefined)[]}
        />
      )}
    </Field>
  );
}

export interface ControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}
