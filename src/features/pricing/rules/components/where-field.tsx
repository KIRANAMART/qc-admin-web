'use client';

import { useState } from 'react';
import { useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker, type PickerOption } from '@/components/search-picker';
import { FieldShell } from '@/features/products/components/field-shell';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceStore } from '../../types';

/** All stores, one city or one store. Staff of one city don't get "All stores". */
export function whereOptions(stores: PriceStore[], allCities: boolean): PickerOption[] {
  const cities = [...new Map(stores.map(({ city }) => [city.id, city.name]))].toSorted((a, b) =>
    a[1].localeCompare(b[1])
  );
  return [
    ...(allCities ? [{ value: 'all', label: 'All stores' }] : []),
    ...cities.map(([id, name]) => ({ value: `city:${id}`, label: name, hint: 'City' })),
    ...stores.map((store) => ({
      value: `store:${store.id}`,
      label: storeName(store),
      hint: `Store in ${store.city.name}`
    }))
  ];
}

export function WhereField({
  options,
  savedName,
  disabled
}: {
  options: PickerOption[];
  /** For a saved rule whose place is not in the options. */
  savedName?: string;
  disabled: boolean;
}) {
  const field = useFieldContext<string>();
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const found = options.filter(({ label, hint }) =>
    `${label} ${hint ?? ''}`.toLowerCase().includes(words)
  );
  const { value } = field.state;
  return (
    <FieldShell label='Where' required description='All stores, a city or one store'>
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={options.find((one) => one.value === value)?.label ?? savedName ?? null}
          value={value || null}
          placeholder='Pick a place'
          searchPlaceholder='Search cities and stores'
          options={found}
          search={search}
          onSearch={setSearch}
          message={found.length === 0 ? 'Nothing matches.' : null}
          onPick={field.handleChange}
          disabled={disabled}
          invalid={invalid}
          describedBy={describedBy}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
