'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { applicationKeys, type ApplicationListParams } from './keys';

/** GET /partners/applications: one page of a status tab, only cities in the admin's scope (VND-W1.1). */
export function useVendorApplicationList(params: ApplicationListParams) {
  return useQuery({
    queryKey: applicationKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/partners/applications', {
          params: {
            query: {
              status: params.tab === 'all' ? undefined : params.tab,
              search: params.search.trim() || undefined,
              city_id: params.cityId ?? undefined,
              delivery_mode: params.deliveryMode ?? undefined,
              direction: params.direction,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    // Work that someone else finished should not stay in the queue.
    refetchOnMount: 'always',
    // Keep the old rows on screen (dimmed) while the next ones load.
    placeholderData: keepPreviousData
  });
}
