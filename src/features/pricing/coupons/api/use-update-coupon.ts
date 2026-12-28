'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { CouponUpdate } from '../../types';
import { refreshCoupons } from './refresh-coupons';

/** PATCH /pricing/coupons/{coupon}: all values, with the version that was loaded. */
export function useUpdateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: CouponUpdate }) =>
      (
        await unwrap(
          browserApi().PATCH('/pricing/coupons/{coupon}', {
            params: { path: { coupon: id } },
            body
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCoupons(queryClient)
  });
}
