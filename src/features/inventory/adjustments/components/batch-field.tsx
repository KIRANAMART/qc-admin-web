'use client';

import { Field, FieldDescription, FieldLabel, useFieldContext } from '@kiranamart/ui-web';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import type { StockBatch } from '../../types';
import { batchText } from '../lib/batch-text';

/** Which batch the pieces are taken from. Without a choice the one that ends first. */
export function BatchField({ batches, disabled }: { batches: StockBatch[]; disabled: boolean }) {
  const field = useFieldContext<string>();
  return (
    <Field>
      <FieldLabel htmlFor={field.name}>Batch</FieldLabel>
      <NativeSelect
        id={field.name}
        className='w-full'
        disabled={disabled}
        value={field.state.value}
        aria-describedby={`${field.name}-hint`}
        onChange={(e) => field.handleChange(e.target.value)}
      >
        <NativeSelectOption value=''>The batch that ends first</NativeSelectOption>
        {batches.map((batch) => (
          <NativeSelectOption key={batch.id} value={batch.id}>
            {batchText(batch)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldDescription id={`${field.name}-hint`}>
        Choose the one that is printed on the pack
      </FieldDescription>
    </Field>
  );
}
