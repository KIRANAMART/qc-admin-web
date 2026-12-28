'use client';

import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceStore, PricingAbilities } from '../../types';
import { usePackSizePrices } from '../api/use-pack-size-prices';
import { SetPriceForm } from './set-price-form';

interface Props {
  /** Id of the pack size; null while the panel is closed. */
  packSizeId: string | null;
  store: PriceStore;
  abilities: PricingAbilities;
  onClose: () => void;
}

/** PRC-W1.1 "Set price": one pack size, in the store of the page or in several. */
export function SetPricePanel({ packSizeId, store, ...rest }: Props) {
  return (
    <MasterPanel
      open={packSizeId !== null}
      title='Set price'
      description={storeName(store)}
      onClose={rest.onClose}
    >
      {packSizeId && (
        <Loaded key={`${packSizeId} ${store.id}`} packSizeId={packSizeId} store={store} {...rest} />
      )}
    </MasterPanel>
  );
}

function Loaded({
  packSizeId,
  store,
  abilities,
  onClose
}: Omit<Props, 'packSizeId'> & { packSizeId: string }) {
  const query = usePackSizePrices(packSizeId);
  const known = query.data?.stores.some((one) => one.store.id === store.id);
  if (query.data && known && !query.isFetchedAfterMount) {
    // An older answer: the version may have moved on, so wait for the new one.
    return <FormSkeleton label='Loading price' fields={4} />;
  }
  if (query.data && known) {
    return (
      <SetPriceForm
        loaded={query.data}
        storeId={store.id}
        abilities={abilities}
        onReload={async () => (await query.refetch()).data ?? null}
        onClose={onClose}
      />
    );
  }
  if (query.isError || query.data) {
    return (
      <PanelProblem
        what='price'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading price' fields={4} />;
}
