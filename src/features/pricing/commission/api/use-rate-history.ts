'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

export interface RateHistoryParams {
  /** Leave it out for the default and all vendors. */
  vendorId?: string;
  cursor?: string;
}

/** GET /pricing/commission/history: newest first. */
export function useRateHistory({ vendorId, cursor }: RateHistoryParams) {
  return useQuery({
    queryKey: priceKeys.rateHistory({ vendorId, cursor }),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/commission/history', {
          params: { query: { vendor_id: vendorId, cursor } }
        })
      ),
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
