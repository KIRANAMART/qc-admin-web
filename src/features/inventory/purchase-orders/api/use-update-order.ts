'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';
import type { UpdateOrderBody } from '../../types';

/** PUT /inventory/purchase-orders/{id}: the whole draft. Takes back a request for an approval. */
export function useUpdateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateOrderBody }) =>
      (
        await unwrap(
          browserApi().PUT('/inventory/purchase-orders/{purchase_order}', {
            params: { path: { purchase_order: id } },
            body
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshOrders(queryClient)
  });
}
