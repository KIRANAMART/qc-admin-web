'use client';

import Link from 'next/link';
import { parseAsString, useQueryState } from 'nuqs';
import type { ReactNode } from 'react';
import { Button, buttonVariants, Table, TableBody } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { ALL_STORES } from '@/features/pricing/price-list/components/store-picker';
import { useChosenStore } from '@/features/pricing/price-list/hooks/use-chosen-store';
import { usePriceStores } from '@/features/pricing/shared/api/use-price-stores';
import { LoadError } from '@/features/staff-users/components/load-error';
import { STORES_PATH } from '@/features/stores/lib/paths';
import type { Store } from '../../types';

/** Which store a page shows: the one in the URL (`?store=BLR-01`), else the last one on this device. */
export function useStoreOfPage() {
  const stores = usePriceStores();
  const [code, setCode] = useQueryState('store', parseAsString);
  const all = code === ALL_STORES;
  const { store, notFound } = useChosenStore(stores.data, all ? null : code);
  return { stores, store, notFound, all, setCode };
}

/** Draws the page once its store is known, and says why not when it isn't. */
export function StoreGate({
  page: { stores, store, notFound, setCode },
  loading,
  children
}: {
  page: ReturnType<typeof useStoreOfPage>;
  /** For screen readers: "Loading stock". */
  loading: string;
  children: (store: Store, stores: Store[]) => ReactNode;
}) {
  if (stores.isError && !stores.data) {
    return (
      <LoadError what='the stores' error={stores.error} onRetry={() => void stores.refetch()} />
    );
  }
  if (!stores.data) {
    return (
      <div role='status' aria-label={loading} className='overflow-hidden rounded-lg border'>
        <Table>
          <TableBody>
            <SkeletonRows columns={6} rows={8} />
          </TableBody>
        </Table>
      </div>
    );
  }
  if (stores.data.length === 0) {
    return (
      <EmptyPanel
        title='Add a dark store first'
        text='Every store has its own stock. Add your first store, then come back here.'
      >
        <Link href={STORES_PATH} className={buttonVariants()}>
          Go to dark stores
        </Link>
      </EmptyPanel>
    );
  }
  if (notFound || !store) {
    return (
      <EmptyPanel
        title='Store not found'
        text='The link is wrong, or the store is not in your cities.'
      >
        <Button variant='outline' onClick={() => void setCode(null)}>
          Show my stores
        </Button>
      </EmptyPanel>
    );
  }
  return children(store, stores.data);
}
