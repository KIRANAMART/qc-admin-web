import type { QueryClient } from '@tanstack/react-query';
import { cityKeys } from '@/features/cities/api/keys';
import type { Store } from '../types';
import { storeKeys } from './keys';

/** After open or close: show the new state at once and refresh what depends on it. */
export function applyStoreSwitch(queryClient: QueryClient, store: Store) {
  queryClient.setQueryData(storeKeys.detail(store.id), store);
  void queryClient.invalidateQueries({ queryKey: storeKeys.timings(store.id) });
  void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
  // The city list counts open stores, and a city can go live with one.
  void queryClient.invalidateQueries({ queryKey: cityKeys.lists });
}
