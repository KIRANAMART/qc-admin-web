'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import { refreshOrders } from '../../shared/api/refresh-buying';

/** POST /inventory/goods-receipts/{id}/finish: now the goods are in the stock. */
export function useFinishReceipt(receipt: string) {
  const queryClient = useQueryClient();
  return useMutation({
    /** Null when nothing is missing. */
    mutationFn: async (restComesLater: boolean | null) =>
      (
        await unwrap(
          browserApi().POST('/inventory/goods-receipts/{goods_receipt}/finish', {
            params: { path: { goods_receipt: receipt } },
            body: restComesLater === null ? {} : { rest_comes_later: restComesLater }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (detail) => {
      queryClient.setQueryData(buyingKeys.receipt(receipt), detail);
      void refreshOrders(queryClient);
    }
  });
}
