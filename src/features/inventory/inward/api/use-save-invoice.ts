'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { GoodsReceiptDetail, SaveInvoiceBody } from '../../types';
import { withReceipt } from '../lib/receipt-cache';

/** PUT /inventory/goods-receipts/{id}/invoice */
export function useSaveInvoice(receipt: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: SaveInvoiceBody) =>
      (
        await unwrap(
          browserApi().PUT('/inventory/goods-receipts/{goods_receipt}/invoice', {
            params: { path: { goods_receipt: receipt } },
            body
          })
        )
      ).data,
    networkMode: 'always',
    meta: { handlesOwnErrors: true },
    onSuccess: (saved) =>
      queryClient.setQueryData<GoodsReceiptDetail>(buyingKeys.receipt(receipt), (old) =>
        withReceipt(old, saved)
      )
  });
}
