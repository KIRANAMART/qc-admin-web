'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { CouponBody } from '../../types';
import { refreshCoupons } from './refresh-coupons';

/** POST /pricing/coupons. Sent twice by the same person, it answers the coupon that is there. */
export function useCreateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CouponBody) =>
      (await unwrap(browserApi().POST('/pricing/coupons', { body }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCoupons(queryClient)
  });
}
