'use client';

import { Input } from '@kiranamart/ui-web';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';
import type { Moment } from '../lib/ist';

/** A day and a time, Indian time. */
export function MomentField({
  label,
  description,
  min,
  disabled
}: {
  label: string;
  description: string;
  /** First day the calendar offers. */
  min?: string;
  disabled: boolean;
}) {
  const field = useFieldContext<Moment>();
  const { value } = field.state;
  return (
    <FieldShell label={label} required description={description}>
      {(control) => (
        <div className='flex flex-wrap gap-2'>
          <Input
            {...control}
            type='date'
            value={value.date}
            min={min}
            disabled={disabled}
            className='min-w-0 flex-1'
            onBlur={field.handleBlur}
            onChange={(e) => field.handleChange({ ...value, date: e.target.value })}
          />
          <Input
            type='time'
            aria-label={`${label}, time`}
            aria-invalid={control['aria-invalid']}
            aria-describedby={control['aria-describedby']}
            value={value.time}
            disabled={disabled}
            className='w-32 shrink-0'
            onBlur={field.handleBlur}
            onChange={(e) => field.handleChange({ ...value, time: e.target.value })}
          />
        </div>
      )}
    </FieldShell>
  );
}
