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
import { STORE_TYPES, TYPE_LABELS } from '../lib/format';
import type { StoreType } from '../types';

const HINTS: Record<StoreType, string> = {
  company: 'We run it',
  franchise: 'A partner runs it'
};

/** The two type cards: Company or Franchise. */
export function StoreTypeField({ disabled = false }: { disabled?: boolean }) {
  const field = useFieldContext<StoreType>();
  const isInvalid = useFieldInvalid();
  return (
    <FieldSet>
      <FieldLegend variant='label'>Type</FieldLegend>
      <RadioGroup
        name={field.name}
        aria-label='Type'
        value={field.state.value}
        onValueChange={(next) => {
          const type = STORE_TYPES.find((value) => value === next);
          if (type) field.handleChange(type);
        }}
        className='gap-3 sm:grid-cols-2'
      >
        {STORE_TYPES.map((type) => (
          <FieldLabel key={type} htmlFor={`store-type-${type}`}>
            <Field orientation='horizontal' data-disabled={disabled || undefined}>
              <RadioGroupItem
                id={`store-type-${type}`}
                value={type}
                disabled={disabled}
                aria-label={TYPE_LABELS[type]}
                aria-describedby={`store-type-${type}-hint`}
              />
              <FieldContent>
                <FieldTitle>{TYPE_LABELS[type]}</FieldTitle>
                <FieldDescription id={`store-type-${type}-hint`}>{HINTS[type]}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
