'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCoupons } from './refresh-coupons';

/** POST /pricing/coupons/{coupon}/switch-on: only while it has time and uses left. */
export function useSwitchCouponOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note = null }: { id: string; note?: string | null }) =>
      (
        await unwrap(
          browserApi().POST('/pricing/coupons/{coupon}/switch-on', {
            params: { path: { coupon: id } },
            body: { note }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshCoupons(queryClient)
  });
}
