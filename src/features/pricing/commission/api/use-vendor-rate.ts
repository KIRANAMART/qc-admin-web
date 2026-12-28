'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** GET /pricing/commission/vendor-rates/{vendor}: what one vendor pays, its own rate or the default. */
export function useVendorRate(vendorId: string | null) {
  return useQuery({
    queryKey: priceKeys.vendorRate(vendorId ?? ''),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/pricing/commission/vendor-rates/{vendor_id}', {
            params: { path: { vendor_id: vendorId ?? '' } }
          })
        )
      ).data,
    enabled: vendorId !== null,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
