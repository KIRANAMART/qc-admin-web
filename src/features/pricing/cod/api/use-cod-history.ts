'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

export interface CodHistoryParams {
  /** Leave it out for the default and all cities. */
  cityId?: string;
  cursor?: string;
}

/** GET /pricing/cod/history: newest first. */
export function useCodHistory({ cityId, cursor }: CodHistoryParams) {
  return useQuery({
    queryKey: priceKeys.codHistory({ cityId, cursor }),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/cod/history', {
          params: { query: { city_id: cityId, cursor } }
        })
      ),
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
