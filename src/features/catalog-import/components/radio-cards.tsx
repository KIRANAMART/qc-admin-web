'use client';

import { useId } from 'react';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle
} from '@kiranamart/ui-web';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Choice } from '@/features/catalog-masters/shared/components/choice-cards-field';

/** Like ChoiceCardsField, for a choice that is not part of a form. */
export function RadioCards<Value extends string>({
  legend,
  options,
  value,
  onChange,
  disabled = false
}: {
  legend: string;
  options: Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <FieldSet>
      <FieldLegend variant='label'>{legend}</FieldLegend>
      <RadioGroup
        aria-label={legend}
        value={value}
        onValueChange={(next) => {
          const option = options.find((one) => one.value === next);
          if (option) onChange(option.value);
        }}
        className='gap-3'
      >
        {options.map((option) => (
          <FieldLabel key={option.value} htmlFor={`${id}-${option.value}`}>
            <Field orientation='horizontal' data-disabled={disabled || undefined}>
              <RadioGroupItem
                id={`${id}-${option.value}`}
                value={option.value}
                disabled={disabled}
                aria-label={option.title}
                aria-describedby={`${id}-${option.value}-hint`}
              />
              <FieldContent>
                <FieldTitle>{option.title}</FieldTitle>
                <FieldDescription id={`${id}-${option.value}-hint`}>{option.hint}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}
