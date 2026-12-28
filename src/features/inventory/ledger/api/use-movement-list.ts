'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { MovementType } from '../../types';

export interface MovementListParams {
  storeId: string;
  /** The history of one product. */
  packSizeId?: string;
  types: MovementType[];
  search: string;
  actorId: string | null;
  from?: string;
  to?: string;
  cursor: string | null;
}

/** GET /inventory/movements: the ledger, newest first. Older pages come with a cursor. */
export function useMovementList(params: MovementListParams, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.movements(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/movements', {
          params: {
            query: {
              store_id: params.storeId,
              pack_size_id: params.packSizeId,
              'types[]': params.types.length > 0 ? params.types : undefined,
              search: params.search.trim() || undefined,
              actor_id: params.actorId ?? undefined,
              from: params.from,
              to: params.to,
              cursor: params.cursor ?? undefined
            }
          }
        })
      ),
    enabled,
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
