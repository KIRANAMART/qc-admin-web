'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';

/** POST /inventory/adjustments/{id}/reject: the pieces are for sale again. */
export function useRejectAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      (
        await unwrap(
          browserApi().POST('/inventory/adjustments/{stock_adjustment}/reject', {
            params: { path: { stock_adjustment: id } },
            body: { reason }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
