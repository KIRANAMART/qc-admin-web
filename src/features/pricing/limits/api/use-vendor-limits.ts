'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { VendorLimit } from '../../types';

/** GET /pricing/vendor-limits: how far below MRP a vendor may go, the default first. */
export function useVendorLimits() {
  return useQuery({
    queryKey: priceKeys.limits,
    queryFn: async () =>
      (await unwrap(browserApi().GET('/pricing/vendor-limits'))).data as unknown as VendorLimit[],
    // The tab shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
