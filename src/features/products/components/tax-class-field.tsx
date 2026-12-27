'use client';

import { useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { useTaxClassSearch } from '../hooks/use-tax-class-search';
import type { Picked } from '../schemas/product';
import { FieldShell } from './field-shell';

/** HSN code and GST rate of the product: exactly one class. */
export function TaxClassField({ disabled, onAdd }: { disabled: boolean; onAdd?: () => void }) {
  const field = useFieldContext<Picked | null>();
  const { taxClasses, search, onSearch, options, message, more } = useTaxClassSearch();
  const { value } = field.state;
  return (
    <FieldShell label='Tax class' required description='Prices include GST'>
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={value?.name ?? null}
          value={value?.id ?? null}
          placeholder='Search name or HSN'
          searchPlaceholder='Search name or HSN code'
          options={options}
          search={search}
          onSearch={onSearch}
          message={message}
          more={more}
          action={onAdd && { label: 'Add tax class', onClick: onAdd }}
          onPick={(picked) => {
            const taxClass = taxClasses.find((one) => one.id === picked);
            if (taxClass) field.handleChange({ id: taxClass.id, name: taxClass.name });
          }}
          disabled={disabled}
          invalid={invalid}
          describedBy={describedBy}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
