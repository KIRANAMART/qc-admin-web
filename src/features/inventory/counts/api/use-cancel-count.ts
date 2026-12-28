'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCounts } from './refresh-counts';

/** POST /inventory/counts/{id}/cancel: throws the numbers away. The stock does not change. */
export function useCancelCount(countId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/inventory/counts/{stock_count}/cancel', {
            params: { path: { stock_count: countId } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Not awaited: the page of the count changes with it, and what follows must still run.
    onSuccess: () => void refreshCounts(queryClient)
  });
}
