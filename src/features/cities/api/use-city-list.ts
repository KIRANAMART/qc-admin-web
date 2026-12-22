'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { cityKeys, type CityListParams } from './keys';

/** GET /stores/cities: one server page of the cities in the admin's scope (STR-W1.1). */
export function useCityList(params: CityListParams) {
  return useQuery({
    queryKey: cityKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/stores/cities', {
          params: {
            query: {
              search: params.search.trim() || undefined,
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
