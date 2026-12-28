'use client';

import {
  FieldError,
  FieldLegend,
  FieldSet,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { REASON_HINTS, REASON_LABELS, REASONS } from '../lib/reasons';
import type { AdjustInput } from '../schemas/adjustment';

/** Why comes first: it decides if pieces go out or come in. */
export function ReasonField() {
  const field = useFieldContext<AdjustInput['reason']>();
  const invalid = useFieldInvalid();
  const { value } = field.state;
  return (
    <FieldSet className='gap-2'>
      <FieldLegend variant='label'>
        Why<span aria-hidden='true'> *</span>
      </FieldLegend>
      <ToggleGroup
        variant='outline'
        spacing={2}
        className='flex-wrap'
        value={value ? [value] : []}
        onValueChange={(next) => {
          const [picked] = next;
          // A second click on the same one keeps it.
          const reason = REASONS.find((one) => one === picked);
          if (reason) field.handleChange(reason);
        }}
      >
        {REASONS.map((reason) => (
          <ToggleGroupItem
            key={reason}
            value={reason}
            aria-invalid={invalid || undefined}
            className='aria-pressed:border-primary aria-pressed:bg-primary/10 rounded-full px-3.5 aria-pressed:font-semibold'
          >
            {REASON_LABELS[reason]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className='text-muted-foreground text-sm'>
        {value ? REASON_HINTS[value] : 'Choose a reason first'}
      </p>
      {invalid && <FieldError errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
