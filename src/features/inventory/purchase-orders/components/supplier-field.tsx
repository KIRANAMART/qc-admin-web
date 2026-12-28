'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';
import { useSupplierList } from '../../suppliers/api/use-supplier-list';
import { termsText } from '../../suppliers/lib/supplier-text';
import type { Supplier } from '../../types';

const FOUND = 20;

/** Active suppliers that deliver to the city of the store. */
export function SupplierField({
  cityId,
  name,
  hint,
  disabled,
  onPick
}: {
  /** Null while no store is chosen. */
  cityId: string | null;
  /** Of the chosen one. */
  name: string | null;
  hint: string;
  disabled: boolean;
  onPick: (supplier: Supplier) => void;
}) {
  const field = useFieldContext<string>();
  const [search, setSearch] = useState('');
  const { data, isError } = useSupplierList(
    { search, cityId, status: 'active', page: 1, perPage: FOUND },
    cityId !== null
  );
  const suppliers = data?.data ?? [];
  return (
    <FieldShell label='Supplier' required description={hint}>
      {(control) => (
        <SearchPicker
          id={control.id}
          text={name}
          value={field.state.value || null}
          options={suppliers.map((one) => ({
            value: one.id,
            label: one.name,
            hint: termsText(one)
          }))}
          search={search}
          onSearch={setSearch}
          onPick={(id) => {
            const picked = suppliers.find((one) => one.id === id);
            if (picked) onPick(picked);
          }}
          placeholder='Choose a supplier'
          searchPlaceholder='Search suppliers'
          message={
            isError
              ? "Couldn't load the suppliers."
              : !data
                ? 'Loading…'
                : suppliers.length === 0
                  ? 'No active supplier of this city matches.'
                  : null
          }
          more={(data?.meta.total ?? 0) > FOUND ? 'Type to find more' : null}
          disabled={disabled || cityId === null}
          invalid={control['aria-invalid'] ?? false}
          describedBy={control['aria-describedby']}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
