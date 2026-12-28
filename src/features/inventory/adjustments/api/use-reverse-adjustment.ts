'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';

/** POST /inventory/adjustments/{id}/reverse: a second movement brings the pieces back; works once. */
export function useReverseAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/adjustments/{stock_adjustment}/reverse', {
            params: { path: { stock_adjustment: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
