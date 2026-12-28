'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { CountGoodsBody, GoodsReceiptDetail } from '../../types';
import { withLine } from '../lib/receipt-cache';

/** PUT /inventory/goods-receipts/{id}/lines/{line}. Sending the same again changes nothing. */
export function useCountGoods(receipt: string) {
  const queryClient = useQueryClient();
  const queryKey = buyingKeys.receipt(receipt);
  return useMutation({
    mutationFn: async ({ lineId, body }: { lineId: string; body: CountGoodsBody }) =>
      (
        await unwrap(
          browserApi().PUT('/inventory/goods-receipts/{goods_receipt}/lines/{receipt_line}', {
            params: { path: { goods_receipt: receipt, receipt_line: lineId } },
            body
          })
        )
      ).data,
    // Without a connection it has to fail at once, so the numbers are kept on this device.
    networkMode: 'always',
    meta: { handlesOwnErrors: true },
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: (line) =>
      queryClient.setQueryData<GoodsReceiptDetail>(queryKey, (old) => withLine(old, line))
  });
}
