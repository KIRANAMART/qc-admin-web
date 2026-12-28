'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/stock/{id}: the numbers of now, the value of a piece, and from which value on somebody has to approve. */
export function useStockItem(id: string | null) {
  return useQuery({
    queryKey: stockKeys.item(id ?? ''),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/stock/{stock_item}', {
            params: { path: { stock_item: id! } }
          })
        )
      ).data,
    enabled: id !== null,
    meta: { handlesOwnErrors: true }
  });
}
