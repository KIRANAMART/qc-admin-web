'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

/** Two people can count one delivery, so the numbers of the other one show up by themselves. */
const AGAIN_MS = 30_000;

/** GET /inventory/goods-receipts/{id}, by id or number (GR-000037), with all products. */
export function useReceipt(id: string) {
  return useQuery({
    queryKey: buyingKeys.receipt(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/goods-receipts/{goods_receipt}', {
            params: { path: { goods_receipt: id } }
          })
        )
      ).data,
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.receipt.status === 'counting' ? AGAIN_MS : false),
    meta: { handlesOwnErrors: true }
  });
}
