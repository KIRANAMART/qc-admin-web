'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from './refresh-prices';

/** POST .../new-packs-only: no pack with the old, lower MRP is left, so rules may go above it. */
export function useNewPacksOnly() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ packSizeId, storeId }: { packSizeId: string; storeId: string }) =>
      unwrap(
        browserApi().POST('/pricing/prices/{pack_size}/new-packs-only', {
          params: { path: { pack_size: packSizeId } },
          body: { store_ids: [storeId] }
        })
      ),
    onSuccess: () => void refreshPrices(queryClient)
  });
}
