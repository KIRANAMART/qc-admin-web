'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** GET /pricing/coupons/{coupon}/history: newest first. */
export function useCouponHistory(id: string, cursor?: string) {
  return useQuery({
    queryKey: priceKeys.couponHistory(id, cursor),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/coupons/{coupon}/history', {
          params: { path: { coupon: id }, query: { cursor } }
        })
      ),
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
