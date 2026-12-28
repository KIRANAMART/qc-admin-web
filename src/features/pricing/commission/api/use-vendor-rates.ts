'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

export interface VendorRatesParams {
  search: string;
  cityId: string | null;
  page: number;
  perPage: number;
}

/** GET /pricing/commission/vendor-rates: only the vendors with a rate of their own. */
export function useVendorRates(params: VendorRatesParams) {
  return useQuery({
    queryKey: priceKeys.vendorRates(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/commission/vendor-rates', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              city_id: params.cityId ?? undefined,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    placeholderData: keepPreviousData,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
