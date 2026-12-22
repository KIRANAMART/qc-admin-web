import type { QueryClient } from '@tanstack/react-query';
import type { Vendor } from '../types';
import { vendorKeys } from './keys';

/** Every write answers with the whole vendor: show it at once and refresh what depends on it. */
export function applyVendor(queryClient: QueryClient, vendor: Vendor) {
  // Only when the vendor page is open: from the list, private data has no place in the cache.
  queryClient.setQueryData<Vendor>(vendorKeys.detail(vendor.id), (shown) => shown && vendor);
  void queryClient.invalidateQueries({ queryKey: vendorKeys.staff(vendor.id) });
  void queryClient.invalidateQueries({ queryKey: vendorKeys.lists });
}
