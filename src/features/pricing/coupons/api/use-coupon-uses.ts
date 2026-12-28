'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { CouponUseStatus } from '../../types';
import { placeFilter } from '../lib/place-filter';
import type { CouponReportParams } from './use-coupon-report';

export interface CouponUsesParams extends CouponReportParams {
  couponId: string;
  /** Leave it out for both. */
  status?: CouponUseStatus;
  page: number;
  perPage: number;
}

/** GET /pricing/coupons/{coupon}/uses: its orders, newest first; meta.usage has the numbers of the days. */
export function useCouponUses(params: CouponUsesParams, enabled: boolean) {
  const { couponId, where, perPage, ...query } = params;
  return useQuery({
    queryKey: priceKeys.couponUses(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/coupons/{coupon}/uses', {
          params: {
            path: { coupon: couponId },
            query: { ...query, ...placeFilter(where), per_page: perPage }
          }
        })
      ),
    placeholderData: keepPreviousData,
    enabled,
    meta: { handlesOwnErrors: true }
  });
}
