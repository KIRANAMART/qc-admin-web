'use client';

import { useState } from 'react';
import { Input } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';
import type { Store } from '../../types';

/** One order goes to one store. After the first save it stays, because pieces and prices belong to it. */
export function StoreField({
  stores,
  locked,
  disabled,
  onPick
}: {
  stores: Store[];
  /** Name of the store of a saved order. */
  locked: string | null;
  disabled: boolean;
  onPick: (store: Store) => void;
}) {
  const field = useFieldContext<string>();
  const [search, setSearch] = useState('');
  const chosen = stores.find(({ id }) => id === field.state.value);
  const options = stores
    .filter((one) => storeName(one).toLowerCase().includes(search.trim().toLowerCase()))
    .map((one) => ({ value: one.id, label: storeName(one), hint: one.city.name }));
  return (
    <FieldShell
      label='Store'
      required
      description={locked ? 'Can’t be changed any more' : 'Where the goods go'}
    >
      {(control) =>
        locked ? (
          <Input {...control} value={locked} readOnly disabled />
        ) : (
          <SearchPicker
            id={control.id}
            text={chosen ? storeName(chosen) : null}
            value={chosen?.id ?? null}
            options={options}
            search={search}
            onSearch={setSearch}
            onPick={(id) => {
              const store = stores.find((one) => one.id === id);
              if (store) onPick(store);
            }}
            placeholder='Choose a store'
            searchPlaceholder='Search stores'
            message={options.length === 0 ? 'No store matches.' : null}
            disabled={disabled}
            invalid={control['aria-invalid'] ?? false}
            describedBy={control['aria-describedby']}
            className='w-full'
          />
        )
      }
    </FieldShell>
  );
}
