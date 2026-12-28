import { StorePicker } from '@/features/pricing/price-list/components/store-picker';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import type { Store } from '../../types';

/** The store of the page. Somebody with one store has nothing to choose. */
export function StoreBar({
  stores,
  store,
  all,
  onPick
}: {
  stores: Store[];
  /** Null = all stores. */
  store: Store | null;
  all?: string;
  onPick: (code: string) => void;
}) {
  if (stores.length === 1 && store) {
    return (
      <p className='text-muted-foreground text-sm'>
        <strong className='text-foreground font-medium'>{storeName(store)}</strong>, your store
      </p>
    );
  }
  return <StorePicker stores={stores} store={store} all={all} onPick={onPick} />;
}
