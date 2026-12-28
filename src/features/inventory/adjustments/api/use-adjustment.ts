'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/adjustments/{id}, by id or number (AD-000214). */
export function useAdjustment(id: string) {
  return useQuery({
    queryKey: stockKeys.adjustment(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/adjustments/{stock_adjustment}', {
            params: { path: { stock_adjustment: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true }
  });
}
