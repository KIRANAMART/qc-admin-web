'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import { useSupplier } from '../../suppliers/api/use-supplier';
import type { BuyingAbilities, PurchaseOrderDetail } from '../../types';
import { OrderForm } from './order-form';

/**
 * A new order for one store and one supplier. `items` come from the low stock page, `supplierId`
 * from the page of a supplier.
 */
export function OrderCreate({
  items,
  supplierId,
  abilities
}: {
  items: string[];
  supplierId: string | null;
  abilities: BuyingAbilities;
}) {
  const page = useStoreOfPage();
  const supplier = useSupplier(items.length === 0 ? supplierId : null);
  const [saved, setSaved] = useState<PurchaseOrderDetail | null>(null);
  return (
    <PageContainer
      pageTitle={saved ? `Edit ${saved.order.number}` : 'New purchase order'}
      pageDescription='One order goes to one supplier and one store.'
    >
      <StoreGate page={page} loading='Loading stores'>
        {(store, stores) => {
          if (supplier.isLoading) {
            return <FormSkeleton label='Loading supplier' className='max-w-6xl md:grid-cols-3' />;
          }
          const from = supplier.data?.supplier;
          const delivers = (one: typeof store) =>
            from?.cities.some(({ id }) => id === one.city.id) ?? false;
          // The store opened last may be in a city this supplier doesn't deliver to.
          const start = !from || delivers(store) ? store : (stores.find(delivers) ?? store);
          return (
            <OrderForm
              detail={saved}
              store={start}
              stores={stores}
              supplier={from?.active && delivers(start) ? from : undefined}
              wanted={items}
              abilities={abilities}
              onSaved={setSaved}
              onReload={() => window.location.reload()}
            />
          );
        }}
      </StoreGate>
    </PageContainer>
  );
}
