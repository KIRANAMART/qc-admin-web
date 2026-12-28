'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from './refresh-prices';

export interface CopyPrices {
  storeId: string;
  packSizeIds: string[];
  toStoreIds: string[];
  /** Yes, changes of more than half are right. */
  confirmed?: boolean;
}

/** POST /pricing/prices/copy: the prices of one store, set by hand in others. */
export function useCopyPrices() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ storeId, packSizeIds, toStoreIds, confirmed = false }: CopyPrices) =>
      (
        await unwrap(
          browserApi().POST('/pricing/prices/copy', {
            body: {
              store_id: storeId,
              pack_size_ids: packSizeIds,
              to_store_ids: toStoreIds,
              confirm_unusual: confirmed
            }
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshPrices(queryClient)
  });
}
