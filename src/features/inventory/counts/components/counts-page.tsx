'use client';

import { useQueryState } from 'nuqs';
import { Button } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { InventoryAbilities } from '../../types';
import { countListUrlState } from '../lib/url-state';
import { CountsView } from './counts-view';

/** INV-W1.3 what is on the shelves, compared with what the system says. */
export function CountsPage({ abilities }: { abilities: InventoryAbilities }) {
  const page = useStoreOfPage();
  const [, setStart] = useQueryState('start', countListUrlState.start);
  return (
    <PageContainer
      pageTitle='Stock counts'
      pageDescription='Count what is on the shelves. Differences are checked before the stock changes.'
      pageHeaderAction={
        abilities.canStartCounts &&
        page.store && (
          <Button type='button' data-mobile-full onClick={() => void setStart('1')}>
            Start a count
          </Button>
        )
      }
    >
      <StoreGate page={page} loading='Loading counts'>
        {(store, stores) => (
          <CountsView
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
