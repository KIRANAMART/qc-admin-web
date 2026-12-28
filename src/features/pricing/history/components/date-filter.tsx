'use client';

import { useId } from 'react';
import { Input, Label } from '@kiranamart/ui-web';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { RANGE_LABELS, RANGES, type HistoryRange } from '../lib/url-state';

export function DateFilter({
  range,
  onChange,
  className
}: {
  range: HistoryRange;
  onChange: (range: HistoryRange) => void;
  className?: string;
}) {
  return (
    <NativeSelect
      aria-label='Dates'
      className={className}
      value={range}
      onChange={(e) => onChange(e.target.value as HistoryRange)}
    >
      {RANGES.map((one) => (
        <NativeSelectOption key={one} value={one}>
          {RANGE_LABELS[one]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

/** Own dates, up to 90 days at once. */
export function OwnDates({
  from,
  to,
  problem,
  onChange
}: {
  from: string | null;
  to: string | null;
  problem: string | null;
  onChange: (change: { from?: string | null; to?: string | null }) => void;
}) {
  const id = useId();
  return (
    <div className='flex flex-col gap-1.5'>
      <div className='flex flex-wrap gap-3'>
        {(['from', 'to'] as const).map((name) => (
          <div key={name} className='flex flex-col gap-1'>
            <Label htmlFor={`${id}-${name}`}>{name === 'from' ? 'From' : 'To'}</Label>
            <Input
              id={`${id}-${name}`}
              type='date'
              value={(name === 'from' ? from : to) ?? ''}
              aria-invalid={problem !== null || undefined}
              aria-describedby={problem ? `${id}-problem` : undefined}
              onChange={(e) => onChange({ [name]: e.target.value || null })}
            />
          </div>
        ))}
      </div>
      {problem && (
        <p id={`${id}-problem`} role='alert' className='text-destructive text-sm'>
          {problem}
        </p>
      )}
    </div>
  );
}
