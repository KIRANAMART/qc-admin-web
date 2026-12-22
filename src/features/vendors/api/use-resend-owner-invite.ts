'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { applyVendor } from './apply-vendor';

/** POST .../resend-owner-invite: a new set-password link; the old one stops working. */
export function useResendOwnerInvite(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/partners/vendors/{vendor}/resend-owner-invite', {
            params: { path: { vendor: id } }
          })
        )
      ).data,
    onSuccess: (vendor) => applyVendor(queryClient, vendor)
  });
}
