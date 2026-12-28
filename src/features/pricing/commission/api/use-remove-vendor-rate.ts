'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCommission } from './refresh-commission';

/** POST /pricing/commission/vendor-rates/{vendor}/remove: the vendor pays the default again. */
export function useRemoveVendorRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      vendorId,
      version,
      note
    }: {
      vendorId: string;
      version: number;
      note: string | null;
    }) =>
      (
        await unwrap(
          browserApi().POST('/pricing/commission/vendor-rates/{vendor_id}/remove', {
            params: { path: { vendor_id: vendorId } },
            body: { version, note }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCommission(queryClient)
  });
}
