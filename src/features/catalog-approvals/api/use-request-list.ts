'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { FILTER_MATCH, TAB_STATUS } from '../lib/url-state';
import { requestKeys, type RequestListParams } from './keys';

/** GET /catalog/product-requests: one server page with the counts of the tabs (CAT-W3.1). */
export function useRequestList(params: RequestListParams) {
  return useQuery({
    queryKey: requestKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/product-requests', {
          params: {
            query: {
              status: TAB_STATUS[params.tab] ?? undefined,
              search: params.search.trim() || undefined,
              category_id: params.categoryId ?? undefined,
              match: params.match ? FILTER_MATCH[params.match] : undefined,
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
