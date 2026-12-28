'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** POST /inventory/goods-receipts/{id}/throw-away: started by mistake. Nothing changes in the stock. */
export function useThrowAwayReceipt(receipt: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/inventory/goods-receipts/{goods_receipt}/throw-away', {
            params: { path: { goods_receipt: receipt } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshOrders(queryClient)
  });
}
