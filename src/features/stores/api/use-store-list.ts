'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { storeKeys, type StoreListParams } from './keys';

/** GET /stores: one server page of the stores in the admin's scope (STR-W2.1). */
export function useStoreList(params: StoreListParams) {
  return useQuery({
    queryKey: storeKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/stores', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              city_id: params.cityId ?? undefined,
              type: params.type ?? undefined,
              status: params.status ?? undefined,
              sort: params.sort,
              direction: params.direction,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    // Keep the old rows on screen (dimmed) while the next ones load.
    placeholderData: keepPreviousData
  });
}
