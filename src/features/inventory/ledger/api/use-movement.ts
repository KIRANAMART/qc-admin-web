'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';

/** GET /inventory/movements/{id}. A movement never changes, so it is asked for once. */
export function useMovement(id: string) {
  return useQuery({
    queryKey: stockKeys.movement(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/movements/{stock_movement}', {
            params: { path: { stock_movement: id } }
          })
        )
      ).data,
    staleTime: Infinity,
    meta: { handlesOwnErrors: true }
  });
}
