'use client';

import { useQuery } from '@tanstack/react-query';
import { cityKeys } from '@/features/cities/api/keys';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** Most cities one request may return; Release 1 has a handful. */
const MAX_CITIES = 100;

/** GET /stores/cities: every city in scope, A to Z, for the filter and the form. */
export function useCityOptions(enabled: boolean) {
  return useQuery({
    queryKey: [...cityKeys.lists, 'options'],
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/stores/cities', {
            params: { query: { sort: 'name', per_page: MAX_CITIES } }
          })
        )
      ).data,
    enabled
  });
}
