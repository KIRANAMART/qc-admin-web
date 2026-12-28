'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

export interface ReceiptListParams {
  storeId: string | null;
  search: string;
  from?: string;
  to?: string;
  page: number;
  perPage: number;
}

/** GET /inventory/goods-receipts, only the finished ones, newest first. */
export function useReceiptList(params: ReceiptListParams, enabled: boolean) {
  return useQuery({
    queryKey: buyingKeys.receiptList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/goods-receipts', {
          params: {
            query: {
              status: 'finished',
              store_id: params.storeId ?? undefined,
              search: params.search.trim() || undefined,
              from: params.from,
              to: params.to,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    enabled,
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
