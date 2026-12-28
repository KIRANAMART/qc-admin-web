'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/stock/{id}/batches: the one that ends first is first. */
export function useStockBatches(id: string, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.batches(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/stock/{stock_item}/batches', {
            params: { path: { stock_item: id } }
          })
        )
      ).data,
    enabled,
    // Without them the field is not there, and the batch that ends first is taken.
    meta: { handlesOwnErrors: true }
  });
}
