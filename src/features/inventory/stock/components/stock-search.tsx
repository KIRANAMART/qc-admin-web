'use client';

import { useId } from 'react';
import { Input, Label } from '@kiranamart/ui-web';
import { useSearchText } from '@/hooks/use-search-text';
import { LoadError } from '@/features/staff-users/components/load-error';
import { PackSizeCell } from '@/features/pricing/shared/components/pack-size-cell';
import type { StockItem } from '../../types';
import { useStockList } from '../api/use-stock-list';

const FOUND = 10;

/** Finds a product among those one store keeps, by name, SKU or a scanned barcode. */
export function StockSearch({
  storeId,
  search,
  onSearch,
  onPick,
  isPicked = () => false
}: {
  storeId: string;
  search: string;
  onSearch: (search: string) => void;
  onPick: (item: StockItem) => void;
  isPicked?: (item: StockItem) => boolean;
}) {
  const id = useId();
  const [text, setText] = useSearchText(search, onSearch);
  const asked = search.trim() !== '';
  const found = useStockList(
    {
      storeId,
      status: null,
      search,
      categoryId: null,
      brandId: null,
      sort: 'name',
      page: 1,
      perPage: FOUND
    },
    asked
  );
  const items = found.data?.data ?? [];
  const total = found.data?.meta.total ?? 0;
  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-col gap-1.5'>
        <Label htmlFor={id}>Product</Label>
        <Input
          id={id}
          type='search'
          autoFocus
          autoComplete='off'
          maxLength={60}
          placeholder='Search name, SKU or scan a barcode'
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // A scanner ends with Enter, which would send the form around it.
            if (e.key === 'Enter') e.preventDefault();
          }}
        />
      </div>
      {results()}
    </div>
  );

  function results() {
    if (!asked) return null;
    if (found.isError && !found.data) {
      return (
        <LoadError what='the products' error={found.error} onRetry={() => void found.refetch()} />
      );
    }
    if (!found.data) return <Quiet>Searching…</Quiet>;
    if (total === 0) return <Quiet>No product of this store matches.</Quiet>;
    return (
      <>
        <ul aria-label='Products found' className='flex flex-col gap-2'>
          {items.map(
            (item) =>
              item.pack_size && (
                <li key={item.id}>
                  <button
                    type='button'
                    disabled={isPicked(item)}
                    className='hover:bg-muted flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-left text-sm disabled:opacity-60'
                    onClick={() => onPick(item)}
                  >
                    <PackSizeCell packSize={item.pack_size} />
                    <span className='text-muted-foreground shrink-0 text-xs'>
                      {isPicked(item)
                        ? 'Chosen'
                        : `${item.available.toLocaleString('en-IN')} available`}
                    </span>
                  </button>
                </li>
              )
          )}
        </ul>
        {total > FOUND && <Quiet>Type more to find the others.</Quiet>}
      </>
    );
  }
}

const Quiet = ({ children }: { children: string }) => (
  <p role='status' className='text-muted-foreground text-sm'>
    {children}
  </p>
);
