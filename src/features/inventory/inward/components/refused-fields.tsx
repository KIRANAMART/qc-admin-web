'use client';

import { SelectField } from '../../shared/components/select-field';
import { useCountForm } from '../hooks/use-count-form';
import { REFUSE_LABELS, REFUSE_REASONS } from '../lib/refuse-reasons';

const OPTIONS = [
  { value: '', label: 'Choose' },
  ...REFUSE_REASONS.map((value) => ({ value, label: REFUSE_LABELS[value] }))
];

/** Pieces that never touch the stock: they go back with the driver. */
export function RefusedFields() {
  const form = useCountForm();
  return (
    <div className='grid grid-cols-2 items-start gap-3'>
      <form.AppField name='refused'>
        {(field) => (
          <field.TextField
            label='Refused pieces'
            required
            inputMode='numeric'
            autoComplete='off'
            maxLength={5}
            description='Go back with the driver'
          />
        )}
      </form.AppField>
      <form.AppField name='reason'>
        {() => <SelectField label='Why' required options={OPTIONS} />}
      </form.AppField>
    </div>
  );
}
