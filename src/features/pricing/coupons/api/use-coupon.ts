'use client';

import { useQuery } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';
import { fetchCoupon } from './fetch-coupon';

/** One coupon, to look at. */
export function useCoupon(id: string | null) {
  return useQuery({
    queryKey: priceKeys.coupon(id ?? ''),
    queryFn: () => fetchCoupon(id ?? ''),
    enabled: id !== null,
    meta: { handlesOwnErrors: true }
  });
}
