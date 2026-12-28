'use client';

import { useId, useState, type ReactNode } from 'react';
import { Input, Label } from '@kiranamart/ui-web';
import { useSearchText } from '@/hooks/use-search-text';
import { PackSizeCell } from '@/features/pricing/shared/components/pack-size-cell';
import { formatPaise } from '@/features/products/lib/money';
import type { ProductToOrder } from '../../types';
import { useProductsToOrder } from '../api/use-products-to-order';

/** Finds an active product by name, SKU or a scanned barcode. */
export function AddProduct({
  storeId,
  supplierId,
  disabled,
  isPicked,
  onPick
}: {
  storeId: string;
  supplierId: string;
  disabled: boolean;
  isPicked: (id: string) => boolean;
  onPick: (product: ProductToOrder) => void;
}) {
  const id = useId();
  const [search, setSearch] = useState('');
  const [text, setText] = useSearchText(search, setSearch);
  const ready = supplierId !== '' && storeId !== '';
  const asked = ready && search.trim() !== '';
  const { data, isError, isPlaceholderData } = useProductsToOrder(
    { storeId, supplierId, search },
    asked
  );
  const pick = (product: ProductToOrder) => {
    onPick(product);
    setText('');
    setSearch('');
  };
  return (
    <div className='flex min-w-0 flex-1 flex-col gap-2'>
      <Label htmlFor={id}>Add a product</Label>
      <Input
        id={id}
        type='search'
        autoComplete='off'
        maxLength={60}
        disabled={disabled || !ready}
        placeholder={ready ? 'Search name or SKU, or scan a barcode' : 'Choose a supplier first'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          // Enter would send the form. A scanner ends with it, then the only match is the one.
          e.preventDefault();
          if (text === search && !isPlaceholderData && data?.length === 1) pick(data[0]!);
        }}
      />
      {asked && results()}
    </div>
  );

  function results() {
    if (isError) return <Quiet>Couldn&apos;t load the products. Type again.</Quiet>;
    if (!data) return <Quiet>Searching…</Quiet>;
    if (data.length === 0) return <Quiet>No active product matches.</Quiet>;
    return (
      <ul aria-label='Products found' className='flex flex-col gap-2'>
        {data.map((product) => {
          const { pack_size: size, available, mrp_paise: mrp, price_paise: price } = product;
          const sells = product.supplier_sells_it;
          return (
            <li key={size.id}>
              <button
                type='button'
                disabled={disabled || !sells}
                className='hover:bg-muted flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-left text-sm disabled:opacity-60'
                onClick={() => pick(product)}
              >
                <PackSizeCell packSize={size} />
                <span className='text-muted-foreground flex shrink-0 flex-col text-right text-xs'>
                  <span>
                    {!sells
                      ? 'Medicine, no licence'
                      : isPicked(size.id)
                        ? 'In the order already'
                        : `${available.toLocaleString('en-IN')} available`}
                  </span>
                  <span>
                    {price === null ? 'New here' : `last ${formatPaise(price)}`}
                    {mrp !== null && `, MRP ${formatPaise(mrp)}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }
}

const Quiet = ({ children }: { children: ReactNode }) => (
  <p role='status' className='text-muted-foreground text-sm'>
    {children}
  </p>
);
