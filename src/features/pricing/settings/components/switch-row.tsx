'use client';

import { Switch } from '@/components/ui/switch';
import { useFieldContext } from '@/lib/form-context';

/** A setting that is on or off, with its state in words. */
export function SwitchRow({ label, disabled }: { label: string; disabled: boolean }) {
  const field = useFieldContext<boolean>();
  const on = field.state.value;
  return (
    <div className='flex items-center justify-between gap-3'>
      <span className='font-medium'>{label}</span>
      <span className='flex items-center gap-2 text-sm'>
        <span aria-hidden='true'>{on ? 'On' : 'Off'}</span>
        <Switch
          aria-label={label}
          checked={on}
          disabled={disabled}
          onCheckedChange={field.handleChange}
        />
      </span>
    </div>
  );
}
