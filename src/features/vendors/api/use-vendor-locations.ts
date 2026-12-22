'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { vendorKeys } from './keys';

/** GET /partners/vendors/{id}/locations: all of them, for the Locations and Delivery areas tabs. */
export function useVendorLocations(id: string) {
  return useQuery({
    queryKey: vendorKeys.locations(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/partners/vendors/{vendor}/locations', {
            params: { path: { vendor: id } }
          })
        )
      ).data
  });
}
