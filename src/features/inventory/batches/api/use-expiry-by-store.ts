'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

export interface ByStoreParams {
  days: number;
}

/** GET /inventory/batches/by-store: the store with the most to take off the shelf is first. */
export function useExpiryByStore(params: ByStoreParams) {
  return useQuery({
    queryKey: buyingKeys.expiryByStore(params),
    queryFn: async () =>
      (await unwrap(browserApi().GET('/inventory/batches/by-store', { params: { query: params } })))
        .data,
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
