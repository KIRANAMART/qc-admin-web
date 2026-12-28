'use client';

import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { PriceListItem, PriceListStatus } from '../../types';

export interface PriceListParams {
  /** Null until it is known which store to show. */
  storeId: string | null;
  status: PriceListStatus | null;
  search: string;
  categoryId: string | null;
  brandId: string | null;
  ruleId: string | null;
  sort: 'name' | 'changed';
  page: number;
  perPage: number;
}

/** GET /pricing/prices: one page of the prices of one store (PRC-W1.1). */
export function usePriceList(params: PriceListParams) {
  const { storeId } = params;
  return useQuery({
    queryKey: priceKeys.list(params),
    queryFn:
      storeId === null
        ? skipToken
        : async () => {
            const { data, meta } = await unwrap(
              browserApi().GET('/pricing/prices', {
                params: {
                  query: {
                    store_id: storeId,
                    status: params.status ?? undefined,
                    search: params.search.trim() || undefined,
                    category_id: params.categoryId ?? undefined,
                    brand_id: params.brandId ?? undefined,
                    rule_id: params.ruleId ?? undefined,
                    sort: params.sort,
                    page: params.page,
                    per_page: params.perPage
                  }
                }
              })
            );
            return { data: data as unknown as PriceListItem[], meta };
          },
    // Keep the old rows on screen (dimmed) while the next ones load.
    placeholderData: keepPreviousData,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
