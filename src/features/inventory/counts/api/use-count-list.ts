'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CountStatus } from '../../types';

export interface CountListParams {
  storeId: string;
  status: CountStatus | null;
  page: number;
  perPage: number;
}

/** GET /inventory/counts: those that need somebody first, then the newest (INV-W1.3). */
export function useCountList(params: CountListParams) {
  return useQuery({
    queryKey: stockKeys.countList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/counts', {
          params: {
            query: {
              store_id: params.storeId,
              status: params.status ?? undefined,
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
