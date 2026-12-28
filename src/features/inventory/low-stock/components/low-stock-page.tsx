'use client';

import PageContainer from '@/components/layout/page-container';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { InventoryAbilities } from '../../types';
import { LowStockView } from './low-stock-view';

/** INV-W1.4 what has to be ordered. */
export function LowStockPage({ abilities }: { abilities: InventoryAbilities }) {
  const page = useStoreOfPage();
  return (
    <PageContainer
      pageTitle='Low stock'
      pageDescription='Products that are sold out, or at or below their reorder level.'
    >
      <StoreGate page={page} loading='Loading low stock'>
        {(store, stores) => (
          <LowStockView
            // Ticks belong to what is on the screen.
            key={page.all ? 'all' : store.id}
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
