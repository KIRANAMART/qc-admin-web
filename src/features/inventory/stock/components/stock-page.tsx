'use client';

import Link from 'next/link';
import { useQueryState } from 'nuqs';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import { countsHref } from '../../shared/lib/paths';
import type { InventoryAbilities } from '../../types';
import { SEARCH_FIRST, stockUrlState } from '../lib/url-state';
import { StockView } from './stock-view';

/** INV-W1.1 stock of one store: what is there, what is promised, what can be sold. */
export function StockPage({ abilities }: { abilities: InventoryAbilities }) {
  const page = useStoreOfPage();
  const [, setAdjust] = useQueryState('adjust', stockUrlState.adjust);
  const { store } = page;
  return (
    <PageContainer
      pageTitle='Stock'
      pageDescription='What each store has, what is promised to orders, and what can still be sold.'
      pageHeaderAction={
        store && (
          <>
            {abilities.canStartCounts && (
              <Link
                href={countsHref({ store: store.code, start: '1' })}
                className={cn(buttonVariants({ variant: 'outline' }), 'max-md:flex-1')}
              >
                Count stock
              </Link>
            )}
            {abilities.canAdjust && (
              <Button className='max-md:flex-1' onClick={() => void setAdjust(SEARCH_FIRST)}>
                Adjust stock
              </Button>
            )}
          </>
        )
      }
    >
      <StoreGate page={page} loading='Loading stock'>
        {(shown, stores) => (
          <StockView
            // Another store starts without the messages of the one before.
            key={shown.id}
            store={shown}
            stores={stores}
            abilities={abilities}
            onStore={(code) => void page.setCode(code)}
          />
        )}
      </StoreGate>
    </PageContainer>
  );
}
