'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { BatchTab } from '../../types';

export interface BatchListParams {
  storeId: string;
  tab: BatchTab;
  /** For the tab "soon": days until the last day to sell. */
  days: number;
  search: string;
  page: number;
  perPage: number;
}

/** GET /inventory/batches: what has to be sold first comes first. */
export function useBatchList(params: BatchListParams) {
  return useQuery({
    queryKey: buyingKeys.batchList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/batches', {
          params: {
            query: {
              store_id: params.storeId,
              tab: params.tab,
              days: params.days,
              search: params.search.trim() || undefined,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
