'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

/** POST /inventory/goods-receipts. When somebody counts this order already, it answers that receipt. */
export function useStartReceipt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/goods-receipts', { body: { purchase_order_id: orderId } })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: buyingKeys.receipts })
  });
}
