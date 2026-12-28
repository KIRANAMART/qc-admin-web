'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** POST /inventory/counts/{id}/lines: something on the shelf that is not in the list. */
export function useAddCountProduct(countId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (barcode: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/counts/{stock_count}/lines', {
            params: { path: { stock_count: countId } },
            body: { barcode }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () =>
      Promise.all(
        [stockKeys.linesOfCounts, stockKeys.counts].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      )
  });
}
