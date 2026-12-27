'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Skeleton
} from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { useProductList } from '@/features/products/api/use-product-list';
import { ProductStatusBadge } from '@/features/products/components/product-status-badge';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

const PER_PAGE = 10;

/** "Find a catalog product": for the case the automatic check missed it. Also hidden ones and drafts. */
export function SearchDialog({
  open,
  startWith,
  onPick,
  onClose
}: {
  open: boolean;
  /** The first search: the name the vendor typed. */
  startWith: string;
  onPick: (productId: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className='max-h-[95dvh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Find a catalog product</DialogTitle>
          <DialogDescription>Hidden products and drafts are only for comparing.</DialogDescription>
        </DialogHeader>
        {open && <Search startWith={startWith} onPick={onPick} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function Search({
  startWith,
  onPick,
  onClose
}: {
  startWith: string;
  onPick: (productId: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(startWith);
  const [picked, setPicked] = useState<string | null>(null);
  const search = useDebounce(text, 300);
  const list = useProductList({
    search,
    categoryId: null,
    brandId: null,
    status: null,
    taxClassId: null,
    sort: 'name',
    direction: 'asc',
    page: 1,
    perPage: PER_PAGE
  });
  const products = list.data?.data ?? [];
  const more = (list.data?.meta.total ?? 0) - products.length;

  return (
    <>
      <Input
        type='search'
        aria-label='Search name, SKU or barcode'
        placeholder='Search name, SKU or barcode'
        maxLength={60}
        autoFocus
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPicked(null);
        }}
      />
      {list.isPending ? (
        <div role='status' aria-label='Loading products' className='flex flex-col gap-2'>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className='h-14' />
          ))}
        </div>
      ) : list.isError && !list.data ? (
        <LoadError what='products' error={list.error} onRetry={() => void list.refetch()} />
      ) : products.length === 0 ? (
        <p role='status' className='text-muted-foreground py-4 text-center text-sm'>
          No product matches.
        </p>
      ) : (
        <ul aria-label='Products' className='flex flex-col gap-2'>
          {products.map((product) => (
            <li key={product.id}>
              <button
                type='button'
                aria-pressed={picked === product.id}
                onClick={() => setPicked(product.id)}
                className={cn(
                  'focus-visible:ring-ring/50 flex w-full items-center gap-2.5 rounded-lg border p-2.5 text-left text-sm outline-none focus-visible:ring-3',
                  picked === product.id ? 'border-primary ring-primary ring-1' : 'hover:bg-muted'
                )}
              >
                <CatalogPicture image={product.image} name={product.name} className='size-9' />
                <span className='flex min-w-0 flex-1 flex-col'>
                  <span className='font-medium break-words'>{product.name}</span>
                  <span className='text-muted-foreground text-xs'>
                    {product.number} · {countOf(product.pack_sizes, 'size')}
                  </span>
                </span>
                <ProductStatusBadge status={product.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && <p className='text-muted-foreground text-sm'>{more} more. Type to find them.</p>}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          Cancel
        </Button>
        <Button type='button' disabled={!picked} onClick={() => picked && onPick(picked)}>
          Compare
        </Button>
      </DialogFooter>
    </>
  );
}
