'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** POST /inventory/purchase-orders/{id}/copy: a new draft with the same lines. */
export function useCopyOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, key }: { id: string; key: string }) =>
      (
        await unwrap(
          browserApi().POST('/inventory/purchase-orders/{purchase_order}/copy', {
            params: { path: { purchase_order: id } },
            body: { idempotency_key: key }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshOrders(queryClient)
  });
}
