'use client';

import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import { newPurchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities } from '../../types';
import { OrdersView } from './orders-view';

/** INV-W2.2 (M05.9): what we ordered from suppliers, for one store or all of them. */
export function OrdersPage({ abilities }: { abilities: BuyingAbilities }) {
  const page = useStoreOfPage();
  return (
    <PageContainer
      pageTitle='Purchase orders'
      pageDescription='What your stores order from suppliers, and what came of it.'
      pageHeaderAction={
        page.store && abilities.canCreateOrders ? (
          <Link
            href={newPurchaseOrderHref(page.store.code, [])}
            className={cn(buttonVariants(), 'max-md:flex-1')}
          >
            + New order
          </Link>
        ) : undefined
      }
    >
      <StoreGate page={page} loading='Loading purchase orders'>
        {(store, stores) => (
          <OrdersView
            store={page.all ? null : store}
            stores={stores}
            abilities={abilities}
            onStore={(code) => void page.setCode(code)}
          />
        )}
      </StoreGate>
    </PageContainer>
  );
}
