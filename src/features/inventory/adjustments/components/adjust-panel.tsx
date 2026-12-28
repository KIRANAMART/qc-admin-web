'use client';

import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import type { Adjustment, InventoryAbilities, Store } from '../../types';
import { useStockBatches } from '../../stock/api/use-stock-batches';
import { useStockItem } from '../../stock/api/use-stock-item';
import { SEARCH_FIRST } from '../../stock/lib/url-state';
import { AdjustForm } from './adjust-form';
import type { AdjustInput } from '../schemas/adjustment';
import { AdjustSearch } from './adjust-search';

interface Props {
  /** Id of the stock item, SEARCH_FIRST, or null while the panel is closed. */
  id: string | null;
  store: Store;
  abilities: Pick<InventoryAbilities, 'canViewBatches'>;
  /** What the page knows already, e.g. an expired batch. */
  start?: Partial<AdjustInput>;
  onPick: (id: string) => void;
  /** It is large, so somebody else has to approve it. */
  onWaiting: (adjustment: Adjustment) => void;
  onClose: () => void;
}

/** INV-W1.2 "Adjust stock": damaged, expired, missing, found, or a typing mistake. */
export function AdjustPanel({ id, store, onPick, ...rest }: Props) {
  return (
    <MasterPanel
      open={id !== null}
      title='Adjust stock'
      description={storeName(store)}
      onClose={rest.onClose}
    >
      {id === SEARCH_FIRST ? (
        <AdjustSearch store={store} onPick={onPick} onClose={rest.onClose} />
      ) : (
        id && <Loaded key={id} id={id} {...rest} />
      )}
    </MasterPanel>
  );
}

function Loaded({
  id,
  abilities,
  start,
  onWaiting,
  onClose
}: Omit<Props, 'id' | 'store' | 'onPick'> & { id: string }) {
  const item = useStockItem(id);
  const batches = useStockBatches(id, abilities.canViewBatches);
  if (item.isError) {
    return (
      <PanelProblem
        what='product'
        error={item.error}
        onRetry={() => void item.refetch()}
        onClose={onClose}
      />
    );
  }
  // Numbers from an older visit may be wrong by now.
  if (!item.data || !item.isFetchedAfterMount || (abilities.canViewBatches && batches.isPending)) {
    return <FormSkeleton label='Loading product' fields={4} />;
  }
  return (
    <AdjustForm
      detail={item.data}
      batches={batches.data ?? []}
      start={start}
      onWaiting={onWaiting}
      onClose={onClose}
    />
  );
}
