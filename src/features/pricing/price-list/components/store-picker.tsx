'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceStore } from '../../types';

/** Every store has its own prices, so one is always chosen. */
export function StorePicker({
  stores,
  store,
  onPick
}: {
  stores: PriceStore[];
  store: PriceStore;
  onPick: (code: string) => void;
}) {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const options = stores
    .filter((one) => `${storeName(one)} ${one.city.name}`.toLowerCase().includes(words))
    .map((one) => ({ value: one.code, label: storeName(one), hint: one.city.name }));
  return (
    <div className='flex flex-col gap-1.5 md:flex-row md:items-center md:gap-3'>
      <span className='text-sm font-medium max-md:hidden'>Store</span>
      <SearchPicker
        label='Store'
        text={storeName(store)}
        value={store.code}
        options={options}
        search={search}
        onSearch={setSearch}
        searchPlaceholder='Search stores'
        onPick={onPick}
        message={options.length === 0 ? 'No store matches.' : null}
        className='w-full md:w-72'
      />
      <span className='text-muted-foreground text-sm'>
        {store.type === 'franchise' ? 'Franchise store' : 'Company store'}, {store.city.name}
      </span>
    </div>
  );
}
