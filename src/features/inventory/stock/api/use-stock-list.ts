'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { StockFilter } from '../../types';

export interface StockListParams {
  storeId: string;
  status: StockFilter | null;
  search: string;
  categoryId: string | null;
  brandId: string | null;
  sort: 'name' | 'available' | 'changed';
  page: number;
  perPage: number;
}

/** GET /inventory/stock: one page of what one store has (INV-W1.1). */
export function useStockList(params: StockListParams, enabled = true) {
  return useQuery({
    queryKey: stockKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/stock', {
          params: {
            query: {
              store_id: params.storeId,
              status: params.status ?? undefined,
              search: params.search.trim() || undefined,
              category_id: params.categoryId ?? undefined,
              brand_id: params.brandId ?? undefined,
              sort: params.sort,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    enabled,
    // Keep the old rows on screen (dimmed) while the next ones load.
    placeholderData: keepPreviousData,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
