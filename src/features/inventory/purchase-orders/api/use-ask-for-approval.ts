'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** POST /inventory/purchase-orders/{id}/ask-for-approval, for an order above the limit. */
export function useAskForApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version }: { id: string; version: number }) =>
      (
        await unwrap(
          browserApi().POST('/inventory/purchase-orders/{purchase_order}/ask-for-approval', {
            params: { path: { purchase_order: id } },
            body: { version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshOrders(queryClient)
  });
}
