'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCounts } from './refresh-counts';

/** POST /inventory/counts/{id}/finish: to the review, or finished at once when nothing differs. */
export function useFinishCount(countId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (leaveUncounted: boolean) =>
      (
        await unwrap(
          browserApi().POST('/inventory/counts/{stock_count}/finish', {
            params: { path: { stock_count: countId } },
            body: { leave_uncounted: leaveUncounted }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Not awaited: the page of the count changes with it, and what follows must still run.
    onSuccess: () => void refreshCounts(queryClient)
  });
}
