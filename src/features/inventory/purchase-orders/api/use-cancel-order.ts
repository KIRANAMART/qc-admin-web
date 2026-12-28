'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** POST /inventory/purchase-orders/{id}/cancel: as long as nothing came. The supplier gets an email too. */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      (
        await unwrap(
          browserApi().POST('/inventory/purchase-orders/{purchase_order}/cancel', {
            params: { path: { purchase_order: id } },
            body: { reason }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshOrders(queryClient)
  });
}
