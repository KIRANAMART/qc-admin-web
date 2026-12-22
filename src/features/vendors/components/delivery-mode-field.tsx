'use client';

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  DELIVERY_LABELS,
  DELIVERY_MEANS,
  DELIVERY_MODES
} from '@/features/vendor-applications/lib/labels';
import type { DeliveryMode } from '../types';

/** One card per way of delivering, with what it means. */
export function DeliveryModeField({ disabled = false }: { disabled?: boolean }) {
  const field = useFieldContext<DeliveryMode>();
  const isInvalid = useFieldInvalid();
  return (
    <>
      <RadioGroup
        name={field.name}
        aria-label='Delivery by'
        aria-invalid={isInvalid || undefined}
        value={field.state.value}
        onValueChange={(next) => {
          const mode = DELIVERY_MODES.find((value) => value === next);
          if (mode) field.handleChange(mode);
        }}
        className='gap-3'
      >
        {DELIVERY_MODES.map((mode) => (
          <FieldLabel key={mode} htmlFor={`delivery-${mode}`}>
            <Field orientation='horizontal' data-disabled={disabled || undefined}>
              <RadioGroupItem
                id={`delivery-${mode}`}
                value={mode}
                disabled={disabled}
                aria-label={DELIVERY_LABELS[mode]}
                aria-describedby={`delivery-${mode}-hint`}
              />
              <FieldContent>
                <FieldTitle>{DELIVERY_LABELS[mode]}</FieldTitle>
                <FieldDescription id={`delivery-${mode}-hint`}>
                  {DELIVERY_MEANS[mode]}
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </>
  );
}
