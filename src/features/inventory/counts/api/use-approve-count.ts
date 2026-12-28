'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCounts } from './refresh-counts';

/** POST /inventory/counts/{id}/approve: adds the differences to the stock of now, all or none. */
export function useApproveCount(countId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (recountLineIds: string[]) =>
      (
        await unwrap(
          browserApi().POST('/inventory/counts/{stock_count}/approve', {
            params: { path: { stock_count: countId } },
            body: { recount_line_ids: recountLineIds }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Not awaited: the page of the count changes with it, and what follows must still run.
    onSuccess: () => void refreshCounts(queryClient)
  });
}
