'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCounts } from './refresh-counts';

/** POST /inventory/counts/{id}/reject: no stock changes. Who counted reads the reason. */
export function useRejectCount(countId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/counts/{stock_count}/reject', {
            params: { path: { stock_count: countId } },
            body: { reason }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Not awaited: the page of the count changes with it, and what follows must still run.
    onSuccess: () => void refreshCounts(queryClient)
  });
}
