'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceStore } from '../../types';

export const ALL_STORES = 'all';

/** Every store has its own prices and stock, so one is chosen; some lists can also show `all`. */
export function StorePicker({
  stores,
  store,
  all,
  onPick
}: {
  stores: PriceStore[];
  /** Null = all of them. */
  store: PriceStore | null;
  /** Name of the choice "all stores"; without it there is none. */
  all?: string;
  onPick: (code: string) => void;
}) {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const found = stores
    .filter((one) => `${storeName(one)} ${one.city.name}`.toLowerCase().includes(words))
    .map((one) => ({ value: one.code, label: storeName(one), hint: one.city.name }));
  const options =
    all && words === '' ? [{ value: ALL_STORES, label: all, hint: undefined }, ...found] : found;
  return (
    <div className='flex flex-col gap-1.5 md:flex-row md:items-center md:gap-3'>
      <span className='text-sm font-medium max-md:hidden'>Store</span>
      <SearchPicker
        label='Store'
        text={store ? storeName(store) : (all ?? null)}
        value={store?.code ?? ALL_STORES}
        options={options}
        search={search}
        onSearch={setSearch}
        searchPlaceholder='Search stores'
        onPick={onPick}
        message={options.length === 0 ? 'No store matches.' : null}
        className='w-full md:w-72'
      />
      <span className='text-muted-foreground text-sm'>
        {store
          ? `${store.type === 'franchise' ? 'Franchise store' : 'Company store'}, ${store.city.name}`
          : `${stores.length} stores`}
      </span>
    </div>
  );
}
