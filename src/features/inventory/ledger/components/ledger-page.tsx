'use client';

import PageContainer from '@/components/layout/page-container';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { InventoryAbilities } from '../../types';
import { LedgerView } from './ledger-view';

/** INV-W1.5 every piece that came in or went out. */
export function LedgerPage({ abilities }: { abilities: InventoryAbilities }) {
  const page = useStoreOfPage();
  return (
    <PageContainer
      pageTitle='Movements'
      pageDescription='Every piece that came in or went out: when, why and by whom.'
    >
      <StoreGate page={page} loading='Loading movements'>
        {(store, stores) => (
          <LedgerView
            store={store}
            stores={stores}
            abilities={abilities}
            onStore={(code) => void page.setCode(code)}
          />
        )}
      </StoreGate>
    </PageContainer>
  );
}
