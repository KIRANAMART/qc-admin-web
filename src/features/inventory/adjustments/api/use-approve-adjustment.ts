'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';

/** POST /inventory/adjustments/{id}/approve: changes the stock now, with both names in the movements. */
export function useApproveAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/adjustments/{stock_adjustment}/approve', {
            params: { path: { stock_adjustment: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
