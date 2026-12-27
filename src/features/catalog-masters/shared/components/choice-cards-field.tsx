'use client';

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

export interface Choice<Value extends string> {
  value: Value;
  title: string;
  hint?: string;
}

/** Radio buttons drawn as cards, each with one line that says what it means. */
export function ChoiceCardsField<Value extends string>({
  legend,
  options,
  required = false,
  disabled = false,
  description,
  className
}: {
  legend: string;
  options: Choice<Value>[];
  required?: boolean;
  disabled?: boolean;
  description?: string;
  /** Grid of the cards, e.g. sm:grid-cols-2. */
  className?: string;
}) {
  const field = useFieldContext<Value | ''>();
  const isInvalid = useFieldInvalid();
  const id = (value: string, part = '') => `${field.name}-${value}${part}`;

  return (
    <FieldSet>
      <FieldLegend variant='label'>
        {legend}
        {required && <span aria-hidden='true'> *</span>}
      </FieldLegend>
      <RadioGroup
        name={field.name}
        aria-label={legend}
        value={field.state.value}
        onValueChange={(next) => {
          const option = options.find(({ value }) => value === next);
          if (option) field.handleChange(option.value);
        }}
        className={cn('gap-3', className)}
      >
        {options.map((option) => (
          <FieldLabel key={option.value} htmlFor={id(option.value)}>
            <Field
              orientation='horizontal'
              data-disabled={disabled || undefined}
              data-invalid={isInvalid || undefined}
            >
              <RadioGroupItem
                id={id(option.value)}
                value={option.value}
                disabled={disabled}
                aria-label={option.title}
                aria-invalid={isInvalid || undefined}
                aria-describedby={option.hint ? id(option.value, '-hint') : undefined}
              />
              <FieldContent>
                <FieldTitle>{option.title}</FieldTitle>
                {option.hint && (
                  <FieldDescription id={id(option.value, '-hint')}>{option.hint}</FieldDescription>
                )}
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
