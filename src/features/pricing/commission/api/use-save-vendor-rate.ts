'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { RateBody } from '../types';
import { refreshCommission } from './refresh-commission';

/** PUT /pricing/commission/vendor-rates/{vendor}: version 0 adds the first own rate. */
export function useSaveVendorRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ vendorId, ...body }: RateBody & { vendorId: string }) =>
      (
        await unwrap(
          browserApi().PUT('/pricing/commission/vendor-rates/{vendor_id}', {
            params: { path: { vendor_id: vendorId } },
            body
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCommission(queryClient)
  });
}
