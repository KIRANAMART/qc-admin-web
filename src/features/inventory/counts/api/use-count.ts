'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/counts/{id}, by id or number (SC-000015). */
export function useCount(id: string) {
  return useQuery({
    queryKey: stockKeys.count(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/counts/{stock_count}', {
            params: { path: { stock_count: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true }
  });
}
