'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { FieldShell } from '@/features/products/components/field-shell';
import { useVendorList } from '@/features/vendors/api/use-vendor-list';
import { useDebounce } from '@/hooks/use-debounce';
import { useFieldContext } from '@/lib/form-context';
import type { PickedVendor } from '../types';

const FOUND = 20;

/** Searches all vendors on the server, also suspended ones. */
export function VendorPicker({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<PickedVendor | null>();
  const [search, setSearch] = useState('');
  const vendors = useVendorList({
    search: useDebounce(search, 300),
    cityId: null,
    deliveryMode: null,
    status: null,
    sort: 'name',
    direction: 'asc',
    page: 1,
    perPage: FOUND
  });
  const found = vendors.data?.data ?? [];
  const picked = field.state.value;
  const message = vendors.isError
    ? 'The vendors could not be loaded. Type again to retry.'
    : vendors.isPending
      ? 'Loading vendors…'
      : found.length === 0
        ? 'No vendors match.'
        : null;
  return (
    <FieldShell label='Vendor' required description='Suspended vendors can be picked too'>
      {(control) => (
        <SearchPicker
          id={control.id}
          invalid={control['aria-invalid'] === true}
          describedBy={control['aria-describedby']}
          disabled={disabled}
          text={picked && `${picked.name}, ${picked.number}`}
          value={picked?.id ?? null}
          placeholder='Search name or number'
          searchPlaceholder='Search name or number'
          options={found.map((vendor) => ({
            value: vendor.id,
            label: vendor.shop_name,
            hint: [vendor.number, vendor.city.name, vendor.status === 'suspended' && 'Suspended']
              .filter(Boolean)
              .join(' · ')
          }))}
          message={message}
          more={
            (vendors.data?.meta.total ?? 0) > FOUND ? 'Type more to find other vendors.' : undefined
          }
          search={search}
          onSearch={setSearch}
          onPick={(id) => {
            const vendor = found.find((one) => one.id === id);
            if (vendor) {
              field.handleChange({ id, name: vendor.shop_name, number: vendor.number });
            }
          }}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
