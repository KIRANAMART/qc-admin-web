'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from './refresh-prices';

/** POST /pricing/prices/back-to-rule: the rule sets these prices again, now and from now on. */
export function useBackToRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ storeId, packSizeIds }: { storeId: string; packSizeIds: string[] }) =>
      (
        await unwrap(
          browserApi().POST('/pricing/prices/back-to-rule', {
            body: { store_id: storeId, pack_size_ids: packSizeIds }
          })
        )
      ).data,
    onSuccess: () => void refreshPrices(queryClient)
  });
}
