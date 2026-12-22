'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { vendorKeys, type VendorListParams } from './keys';

/** GET /partners/vendors: one server page of the vendors in the admin's cities (VND-W2.1). */
export function useVendorList(params: VendorListParams) {
  return useQuery({
    queryKey: vendorKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/partners/vendors', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              city_id: params.cityId ?? undefined,
              delivery_mode: params.deliveryMode ?? undefined,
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
