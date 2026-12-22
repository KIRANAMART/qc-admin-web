'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toSuspendBody, type SuspendVendorInput } from '../schemas/suspend-vendor';
import { applyVendor } from './apply-vendor';

/** POST /partners/vendors/{id}/suspend with a reason. 409 when someone else was first. */
export function useSuspendVendor(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SuspendVendorInput) =>
      (
        await unwrap(
          browserApi().POST('/partners/vendors/{vendor}/suspend', {
            params: { path: { vendor: id } },
            body: toSuspendBody(input)
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (vendor) => applyVendor(queryClient, vendor)
  });
}
