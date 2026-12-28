'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import { placeFilter } from '../lib/place-filter';

export interface CouponReportParams {
  from?: string;
  to?: string;
  where: string | null;
}

/** GET /pricing/coupons/report: every coupon used in these days, the most expensive first. */
export function useCouponReport(params: CouponReportParams, enabled: boolean) {
  const { from, to, where } = params;
  return useQuery({
    queryKey: priceKeys.couponReport(params),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/pricing/coupons/report', {
            params: { query: { from, to, ...placeFilter(where) } }
          })
        )
      ).data,
    placeholderData: keepPreviousData,
    enabled,
    meta: { handlesOwnErrors: true }
  });
}
