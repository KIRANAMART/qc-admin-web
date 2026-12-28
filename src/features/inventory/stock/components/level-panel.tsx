'use client';

import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import type { InventoryAbilities, Store } from '../../types';
import { useStockItem } from '../api/use-stock-item';
import { LevelForm } from './level-form';

interface Props {
  /** Id of the stock item; null while the panel is closed. */
  id: string | null;
  stores: Store[];
  abilities: InventoryAbilities;
  onClose: () => void;
}

/** INV-W1.1 "Set reorder level", also opened from the low stock page. */
export function LevelPanel({ id, ...rest }: Props) {
  return (
    <MasterPanel
      open={id !== null}
      title='Set reorder level'
      description='When fewer pieces are left, the product shows under Low stock.'
      onClose={rest.onClose}
    >
      {id && <Loaded key={id} id={id} {...rest} />}
    </MasterPanel>
  );
}

function Loaded({ id, stores, abilities, onClose }: Omit<Props, 'id'> & { id: string }) {
  const query = useStockItem(id);
  // An older answer: the version may have moved on, so wait for the new one.
  if (query.data && query.isFetchedAfterMount) {
    const { stock_item: stock } = query.data;
    const city = stores.find((one) => one.id === stock.store.id)?.city;
    return (
      <LevelForm
        loaded={stock}
        city={
          abilities.wholeCities && city
            ? { name: city.name, stores: stores.filter((one) => one.city.id === city.id).length }
            : null
        }
        onReload={async () => (await query.refetch()).data?.stock_item ?? null}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return (
      <PanelProblem
        what='product'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading reorder level' fields={2} />;
}
