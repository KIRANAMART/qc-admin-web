'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { brandKeys, type BrandListParams } from './keys';

/** GET /catalog/brands: one server page (CAT-W1.2). */
export function useBrandList(params: BrandListParams) {
  return useQuery({
    queryKey: brandKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/brands', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              status: params.status ?? undefined,
              registered: params.registered ?? undefined,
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
