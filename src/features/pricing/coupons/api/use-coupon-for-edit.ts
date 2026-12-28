'use client';

import { useQuery } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';
import { fetchCoupon } from './fetch-coupon';

/**
 * The coupon a form starts with. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useCouponForEdit(id: string) {
  return useQuery({
    queryKey: priceKeys.couponForEdit(id),
    queryFn: () => fetchCoupon(id),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { handlesOwnErrors: true }
  });
}
