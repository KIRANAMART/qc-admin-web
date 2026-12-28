'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CountLineFilter } from '../../types';

export interface CountLinesParams {
  countId: string;
  show: CountLineFilter | null;
  search: string;
  page: number;
  perPage: number;
}

/** GET /inventory/counts/{id}/lines: in shelf order while counting, the largest difference first in the review. */
export function useCountLines(params: CountLinesParams) {
  return useQuery({
    queryKey: stockKeys.countLines(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/counts/{stock_count}/lines', {
          params: {
            path: { stock_count: params.countId },
            query: {
              show: params.show ?? undefined,
              search: params.search.trim() || undefined,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    placeholderData: keepPreviousData,
    // The numbers on the screen are the newest while somebody types them.
    refetchOnWindowFocus: false,
    meta: { handlesOwnErrors: true }
  });
}
