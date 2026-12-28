'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCoupons } from './refresh-coupons';

/** POST /pricing/coupons/{coupon}/switch-off: nobody can use it any more. Orders that used it keep their discount. */
export function useSwitchCouponOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note = null }: { id: string; note?: string | null }) =>
      (
        await unwrap(
          browserApi().POST('/pricing/coupons/{coupon}/switch-off', {
            params: { path: { coupon: id } },
            body: { note }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshCoupons(queryClient)
  });
}
