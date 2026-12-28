'use client';

import PageContainer from '@/components/layout/page-container';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { BuyingAbilities } from '../../types';
import { InwardView } from './inward-view';

/** INV-W2.4 (M05.2): goods that come in, always with a purchase order. */
export function InwardPage({ abilities }: { abilities: BuyingAbilities }) {
  const page = useStoreOfPage();
  return (
    <PageContainer
      pageTitle='Goods inward'
      pageDescription='Count what the supplier brought, then put it into the stock.'
    >
      <StoreGate page={page} loading='Loading goods inward'>
        {(store, stores) => (
          <InwardView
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
