'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCoupons } from './refresh-coupons';

/** DELETE /pricing/coupons/{coupon}: only while nobody has used it. */
export function useDeleteCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/pricing/coupons/{coupon}', { params: { path: { coupon: id } } })
      ),
    meta: { handlesOwnErrors: true },
    // Also when it fails: a customer may have used it meanwhile.
    onSettled: () => refreshCoupons(queryClient)
  });
}
