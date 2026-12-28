'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { PriceSource } from '../../types';

export interface HistoryParams {
  of: 'stores' | 'vendors';
  search?: string;
  storeId?: string;
  packSizeId?: string;
  listingId?: string;
  source?: PriceSource;
  /** YYYY-MM-DD, Indian time. */
  from?: string;
  to?: string;
  cursor?: string;
}

/** GET /pricing/history: changes of prices, newest first, 50 at a time (PRC-W1.4). */
export function usePriceHistory(params: HistoryParams, enabled = true) {
  return useQuery({
    queryKey: priceKeys.history(params),
    enabled,
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/history', {
          params: {
            query: {
              of: params.of,
              search: params.search,
              store_id: params.storeId,
              pack_size_id: params.packSizeId,
              listing_id: params.listingId,
              source: params.source,
              from: params.from,
              to: params.to,
              cursor: params.cursor
            }
          }
        })
      ),
    // Not from one product to the next, only between pages and filters.
    placeholderData: params.packSizeId || params.listingId ? undefined : keepPreviousData,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
