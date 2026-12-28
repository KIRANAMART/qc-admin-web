'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/stock/{id}/reserved: who holds the reserved pieces. */
export function useReservedPieces(id: string) {
  return useQuery({
    queryKey: stockKeys.reserved(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/stock/{stock_item}/reserved', {
            params: { path: { stock_item: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true }
  });
}
