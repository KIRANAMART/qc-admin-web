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
import { CITY_STATUSES } from '../lib/format';
import type { CityStatus } from '../types';

/** The two status cards. Live is locked until a store is ready (`canBeLive`). */
export function CityStatusField({
  canBeLive,
  disabled = false
}: {
  canBeLive: boolean;
  disabled?: boolean;
}) {
  const field = useFieldContext<CityStatus>();
  const isInvalid = useFieldInvalid();
  const options = [
    {
      value: 'coming_soon',
      title: 'Coming soon',
      hint: 'Customers see the coming soon page',
      disabled
    },
    {
      value: 'live',
      title: 'Live',
      hint: canBeLive ? 'Customers can order' : 'Needs one store ready to open',
      disabled: disabled || !canBeLive
    }
  ] as const;

  return (
    <FieldSet>
      <FieldLegend variant='label'>Status</FieldLegend>
      <RadioGroup
        name={field.name}
        aria-label='Status'
        value={field.state.value}
        onValueChange={(next) => {
          const status = CITY_STATUSES.find((value) => value === next);
          if (status) field.handleChange(status);
        }}
        className='gap-3 sm:grid-cols-2'
      >
        {options.map((option) => (
          <FieldLabel key={option.value} htmlFor={`city-status-${option.value}`}>
            <Field orientation='horizontal' data-disabled={option.disabled || undefined}>
              <RadioGroupItem
                id={`city-status-${option.value}`}
                value={option.value}
                disabled={option.disabled}
                aria-label={option.title}
                aria-describedby={`city-status-${option.value}-hint`}
              />
              <FieldContent>
                <FieldTitle>{option.title}</FieldTitle>
                <FieldDescription id={`city-status-${option.value}-hint`}>
                  {option.hint}
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
