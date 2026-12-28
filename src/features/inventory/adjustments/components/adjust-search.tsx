'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import type { Store } from '../../types';
import { StockSearch } from '../../stock/components/stock-search';

/** Opened with the button above the list: which product first. */
export function AdjustSearch({
  store,
  onPick,
  onClose
}: {
  store: Store;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  return (
    <div className='flex flex-1 flex-col gap-5'>
      <StockSearch
        storeId={store.id}
        search={search}
        onSearch={setSearch}
        onPick={(item) => onPick(item.id)}
      />
      <div className='mt-auto border-t py-4'>
        <Button type='button' variant='outline' onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
