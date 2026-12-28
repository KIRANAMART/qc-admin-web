'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { LowStockStatus } from '../../types';

export interface LowStockParams {
  /** Null = all stores of the person. */
  storeId: string | null;
  status: LowStockStatus | null;
  search: string;
  categoryId: string | null;
  brandId: string | null;
  page: number;
  perPage: number;
}

/** GET /inventory/low-stock: sold out first, then the largest gap to the level (INV-W1.4). */
export function useLowStock(params: LowStockParams) {
  return useQuery({
    queryKey: stockKeys.lowStock(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/low-stock', {
          params: {
            query: {
              store_id: params.storeId ?? undefined,
              status: params.status ?? undefined,
              search: params.search.trim() || undefined,
              category_id: params.categoryId ?? undefined,
              brand_id: params.brandId ?? undefined,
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
