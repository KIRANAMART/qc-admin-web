'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toReactivateBody, type ReactivateVendorInput } from '../schemas/reactivate-vendor';
import { applyVendor } from './apply-vendor';

/** POST /partners/vendors/{id}/reactivate. 409 when someone else was first. */
export function useReactivateVendor(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReactivateVendorInput) =>
      (
        await unwrap(
          browserApi().POST('/partners/vendors/{vendor}/reactivate', {
            params: { path: { vendor: id } },
            body: toReactivateBody(input)
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (vendor) => applyVendor(queryClient, vendor)
  });
}
