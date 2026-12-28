'use client';

import Link from 'next/link';
import { parseAsString, useQueryState } from 'nuqs';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { LoadError } from '@/features/staff-users/components/load-error';
import { STORES_PATH } from '@/features/stores/lib/paths';
import { Table, TableBody } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { useMrpRequestList } from '../../mrp-requests/api/use-mrp-request-list';
import { usePriceStores } from '../../shared/api/use-price-stores';
import { downloadPricesHref, MRP_REQUESTS_PATH, PRICE_FILES_PATH } from '../../shared/lib/paths';
import type { PriceStore, PricingAbilities } from '../../types';
import { useChosenStore } from '../hooks/use-chosen-store';
import { PricesView } from './prices-view';

/** PRC-W1.1 store price list: finds out which store to show, then shows its prices. */
export function PricesPage({ abilities }: { abilities: PricingAbilities }) {
  const stores = usePriceStores();
  const [code, setCode] = useQueryState('store', parseAsString);
  const { store, notFound } = useChosenStore(stores.data, code);
  return (
    <PageContainer
      pageTitle='Store price list'
      pageDescription='Every store has its own selling prices, with GST.'
      pageHeaderAction={
        store && abilities.canSetPrices ? (
          <>
            {abilities.canDecideMrp && <MrpRequestsLink />}
            <Link
              href={PRICE_FILES_PATH}
              className={cn(buttonVariants({ variant: 'outline' }), 'max-md:flex-1')}
            >
              Change many with a file
            </Link>
          </>
        ) : store && abilities.canViewPrices ? (
          <Link
            href={downloadPricesHref({ store: store.code })}
            className={cn(buttonVariants({ variant: 'outline' }), 'max-md:flex-1')}
          >
            Download prices
          </Link>
        ) : undefined
      }
    >
      {content()}
    </PageContainer>
  );

  function content() {
    if (stores.isError && !stores.data) {
      return (
        <LoadError what='the stores' error={stores.error} onRetry={() => void stores.refetch()} />
      );
    }
    if (!stores.data) {
      return (
        <div
          role='status'
          aria-label='Loading prices'
          className='overflow-hidden rounded-lg border'
        >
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
          text='Every store has its own price list. Add your first store, then come back here.'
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
    return <PricesView stores={stores.data} store={store as PriceStore} abilities={abilities} />;
  }
}

function MrpRequestsLink() {
  const waiting = useMrpRequestList('waiting', 1).data?.meta.total;
  return (
    <Link
      href={MRP_REQUESTS_PATH}
      className={cn(buttonVariants({ variant: 'outline' }), 'max-md:flex-1')}
    >
      MRP requests{waiting ? ` (${waiting})` : ''}
    </Link>
  );
}
