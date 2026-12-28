'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** DELETE /inventory/purchase-orders/{id}: only drafts. A sent order is cancelled. */
export function useDeleteOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/inventory/purchase-orders/{purchase_order}', {
          params: { path: { purchase_order: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => void refreshOrders(queryClient)
  });
}
