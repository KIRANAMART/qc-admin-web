'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

export interface ExpectedParams {
  storeId: string | null;
  search: string;
  page: number;
  perPage: number;
}

/** GET /inventory/goods-receipts/expected: orders of which something still has to come, late ones first. */
export function useExpectedDeliveries(params: ExpectedParams, enabled: boolean) {
  return useQuery({
    queryKey: buyingKeys.expected(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/goods-receipts/expected', {
          params: {
            query: {
              store_id: params.storeId ?? undefined,
              search: params.search.trim() || undefined,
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
