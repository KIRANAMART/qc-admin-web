'use client';

import PageContainer from '@/components/layout/page-container';
import { PrintButton } from '@/components/print-button';
import { StoreGate, useStoreOfPage } from '../../shared/components/store-gate';
import type { BuyingAbilities } from '../../types';
import { BatchesView } from './batches-view';
import { StoresExpiryView } from './stores-expiry-view';

/** INV-W2.5 (M05.3): what has to be sold or taken off the shelf first. */
export function BatchesPage({ abilities }: { abilities: BuyingAbilities }) {
  const page = useStoreOfPage();
  const onStore = (code: string) => void page.setCode(code);
  return (
    <PageContainer
      pageTitle='Batches and expiry'
      pageDescription='What has to be sold or taken off the shelf first.'
      pageHeaderAction={page.store && !page.all ? <PrintButton label='Print a list' /> : undefined}
    >
      <StoreGate page={page} loading='Loading batches'>
        {(store, stores) =>
          page.all ? (
            <StoresExpiryView stores={stores} onStore={onStore} />
          ) : (
            <BatchesView
              key={store.id}
              store={store}
              stores={stores}
              abilities={abilities}
              onStore={onStore}
            />
          )
        }
      </StoreGate>
    </PageContainer>
  );
}
