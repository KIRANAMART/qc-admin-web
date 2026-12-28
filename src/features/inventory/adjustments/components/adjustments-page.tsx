'use client';

import { useQueryState } from 'nuqs';
import { Button } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { InventoryAbilities } from '../../types';
import { SEARCH_FIRST } from '../../stock/lib/url-state';
import { adjustmentUrlState } from '../lib/url-state';
import { AdjustmentsView } from './adjustments-view';

/** INV-W1.2 every change of the stock by hand, and those that wait for an approval. */
export function AdjustmentsPage({ abilities }: { abilities: InventoryAbilities }) {
  const page = useStoreOfPage();
  const [, setAdjust] = useQueryState('adjust', adjustmentUrlState.adjust);
  return (
    <PageContainer
      pageTitle='Adjustments'
      pageDescription='Damaged, expired, missing or found pieces, and typing mistakes.'
      pageHeaderAction={
        page.store && abilities.canAdjust ? (
          <Button className='max-md:flex-1' onClick={() => void setAdjust(SEARCH_FIRST)}>
            Adjust stock
          </Button>
        ) : undefined
      }
    >
      <StoreGate page={page} loading='Loading adjustments'>
        {(store, stores) => (
          <AdjustmentsView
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
