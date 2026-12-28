'use client';

import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { usePriceStores } from '@/features/pricing/shared/api/use-price-stores';
import { purchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, PurchaseOrderDetail } from '../../types';
import { useOrderForEdit } from '../api/use-order-for-edit';
import { useProductsToOrder } from '../api/use-products-to-order';
import { factsById, factsOfLine, type FactsById } from '../lib/line-facts';
import { OrderForm } from './order-form';
import { OrderProblem } from './order-problem';

/** Only a draft can be changed. The supplier has a sent one on paper. */
export function OrderEdit({ id, abilities }: { id: string; abilities: BuyingAbilities }) {
  const query = useOrderForEdit(id);
  const stores = usePriceStores();
  const [saved, setSaved] = useState<PurchaseOrderDetail | null>(null);
  const [reloads, setReloads] = useState(0);
  const loaded = query.data;
  const products = useProductsToOrder(
    {
      storeId: loaded?.order.store.id ?? '',
      supplierId: loaded?.order.supplier.id ?? '',
      ids: loaded?.lines.map((line) => line.pack_size_id)
    },
    // Without the right to make orders there are no hints, but the form works.
    abilities.canCreateOrders && loaded?.order.status === 'draft' && loaded.lines.length > 0
  );
  const detail = saved ?? loaded;

  const error = (loaded ? null : query.error) ?? (stores.data ? null : stores.error);
  if (error) {
    return (
      <OrderProblem
        error={error}
        onRetry={() => void Promise.all([query.refetch(), stores.refetch()])}
      />
    );
  }
  if (!loaded || !detail || !stores.data || products.isLoading) {
    return (
      <PageContainer pageTitle='Edit purchase order'>
        <FormSkeleton label='Loading order' className='max-w-6xl md:grid-cols-3' />
      </PageContainer>
    );
  }
  const { number, status, supplier } = detail.order;
  if (status !== 'draft') {
    return (
      <PageContainer pageTitle={number} pageDescription={supplier.name}>
        <EmptyPanel
          title='This order can’t be changed any more'
          text='It was sent already. To change it, cancel it and make a copy.'
        >
          <Link href={purchaseOrderHref(number)} className={buttonVariants()}>
            Open the order
          </Link>
        </EmptyPanel>
      </PageContainer>
    );
  }
  const facts: FactsById = new Map([
    ...loaded.lines.map((line) => [line.pack_size_id, factsOfLine(line)] as const),
    ...factsById(products.data ?? [], loaded.order.supplier.id)
  ]);
  return (
    <PageContainer pageTitle={`Edit ${number}`} pageDescription={supplier.name}>
      <OrderForm
        key={reloads}
        detail={detail}
        stores={stores.data}
        startFacts={facts}
        abilities={abilities}
        onSaved={setSaved}
        onReload={() => void reload()}
      />
    </PageContainer>
  );

  async function reload() {
    const { isSuccess } = await query.refetch();
    if (!isSuccess) return;
    setSaved(null);
    setReloads((n) => n + 1);
  }
}
